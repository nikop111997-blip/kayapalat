
import clientPromise from "@/lib/mongodb";
import { sendMetaEvent } from "@/lib/metaCapi";
import { randomUUID } from "crypto";
import {
  STEPS,
  firstNameOf,
  normalizeAnswers,
  sanitizeAnswers,
  validateAnswers,
} from "@/lib/applicationSchema";
import { ROUTE_STATUS, getRoute } from "@/lib/qualification";

const DB_NAME = process.env.MONGODB_DB || "kayakalap";
const COLLECTION = "wellness_applications";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const isValidId = (id) => typeof id === "string" && UUID_RE.test(id);

let indexReady;
async function getCollection() {
  const client = await clientPromise;
  const col = client.db(DB_NAME).collection(COLLECTION);
  // Unique applicationId also blocks duplicate submissions of the same application.
  indexReady ??= col
    .createIndex({ applicationId: 1 }, { unique: true })
    .catch((e) => {
      indexReady = undefined;
      console.error("Index error:", e.message);
    });
  await indexReady;
  return col;
}

function clientInfo(req) {
  const fwd = req.headers.get("x-forwarded-for");
  return {
    ip: fwd ? fwd.split(",")[0].trim() : req.headers.get("x-real-ip") || null,
    userAgent: req.headers.get("user-agent") || null,
    eventSourceUrl: req.headers.get("referer") || process.env.NEXT_PUBLIC_SITE_URL || null,
  };
}

function sanitizeTracking(t) {
  const s = (v) => (typeof v === "string" && v ? v.slice(0, 300) : null);
  t = t && typeof t === "object" ? t : {};
  return {
    utm_source: s(t.utm_source) || "direct",
    utm_medium: s(t.utm_medium) || "website",
    utm_campaign: s(t.utm_campaign) || "default",
    utm_term: s(t.utm_term),
    utm_content: s(t.utm_content),
    referrer: s(t.referrer),
    metaAttribution: {
      fbclid: s(t.fbclid),
      fbp: s(t.fbp),
      fbc: s(t.fbc),
      capturedAt: new Date(),
    },
  };
}

// ------------------------------------------------------------------- GET
export async function GET(req) {
  try {
    const id = new URL(req.url).searchParams.get("id");
    if (!isValidId(id)) return json({ success: false, message: "Invalid application ID" }, 400);

    const col = await getCollection();
    const doc = await col.findOne(
      { applicationId: id },
      { projection: { _id: 0, answers: 1, currentStep: 1, submissionState: 1, route: 1 } }
    );
    if (!doc) return json({ success: true, found: false });

    if (doc.submissionState === "submitted") {
      return json({
        success: true,
        found: true,
        submitted: true,
        route: doc.route,
        firstName: firstNameOf(doc.answers?.fullName),
      });
    }
    return json({
      success: true,
      found: true,
      submitted: false,
      answers: doc.answers || {},
      currentStep: doc.currentStep || 0,
    });
  } catch (error) {
    console.error("Application GET error:", error);
    return json({ success: false, message: "Server error" }, 500);
  }
}

// ----------------------------------------------------------------- PATCH
export async function PATCH(req) {
  try {
    const body = await req.json();
    if (!isValidId(body.applicationId)) {
      return json({ success: false, message: "Invalid application ID" }, 400);
    }

    const clean = sanitizeAnswers(body.answers);
    const step = Number.isInteger(body.step) && body.step >= 0 && body.step < STEPS.length ? body.step : 0;
    const { ip, userAgent } = clientInfo(req);

    const set = { updatedAt: new Date(), currentStep: step };
    for (const [k, v] of Object.entries(clean)) set[`answers.${k}`] = v;

    const col = await getCollection();
    try {
      await col.updateOne(
        { applicationId: body.applicationId, submissionState: { $ne: "submitted" } },
        {
          $set: set,
          $setOnInsert: {
            submissionState: "draft",
            createdAt: new Date(),
            tracking: sanitizeTracking(body.tracking),
            ip,
            userAgent,
          },
        },
        { upsert: true }
      );
    } catch (e) {
      // Filter missed because the application is already submitted -> upsert hits the unique index.
      if (e?.code === 11000) {
        return json({ success: false, message: "Application already submitted" }, 409);
      }
      throw e;
    }

    return json({ success: true, savedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Application PATCH error:", error);
    return json({ success: false, message: "Server error. Please try again." }, 500);
  }
}

// ------------------------------------------------------------------ POST
export async function POST(req) {
  try {
    const body = await req.json();
    const { applicationId } = body;
    if (!isValidId(applicationId)) {
      return json({ success: false, message: "Invalid application ID" }, 400);
    }

    // Strict validation of the whole application (never trust the client).
    const clean = sanitizeAnswers(body.answers);
    const errors = validateAnswers(clean);
    if (Object.keys(errors).length) {
      return json({ success: false, message: "Please fix the highlighted fields.", errors }, 400);
    }

    const answers = normalizeAnswers(clean);
    const route = getRoute(answers); // computed server-side only
    const { ip, userAgent, eventSourceUrl } = clientInfo(req);
    const tracking = sanitizeTracking(body.tracking);
    const now = new Date();
    const eventId = randomUUID(); // shared with the browser Pixel for deduplication

    const col = await getCollection();

    // Flag (don't block) repeat applications from the same email for the reviewer.
    const duplicateEmail =
      (await col.countDocuments({
        "answers.email": answers.email,
        submissionState: "submitted",
        applicationId: { $ne: applicationId },
      })) > 0;

    try {
      await col.updateOne(
        { applicationId, submissionState: { $ne: "submitted" } },
        {
          $set: {
            answers,
            submissionState: "submitted",
            route,
            status: ROUTE_STATUS[route],
            currentStep: STEPS.length - 1,
            submittedAt: now,
            consentAt: now,
            updatedAt: now,
            flags: { duplicateEmail },
            // Review decisions are tracked separately from the original submission.
            review: { reviewer: null, decision: null, notes: null, decidedAt: null },
            booking: { bookingId: null, linkSentAt: null, startsAt: null, timeZone: null },
            metaCapi: { eventId, eventName: "Lead", status: "pending", sentAt: null, response: null },
            ip,
            userAgent,
          },
          $setOnInsert: { createdAt: now, tracking },
        },
        { upsert: true }
      );
    } catch (e) {
      if (e?.code === 11000) {
        return json({ success: false, message: "This application has already been submitted." }, 409);
      }
      throw e;
    }

    // ---- Meta Conversions API (non-blocking for the applicant) ----
    let metaStatus = "not_configured";
    if (process.env.META_PIXEL_ID && process.env.META_ACCESS_TOKEN) {
      try {
        const metaResponse = await sendMetaEvent({
          eventName: "Lead",
          eventId,
          lead: { email: answers.email, phone: answers.whatsappE164.replace(/\D/g, "") },
          metaAttribution: tracking.metaAttribution,
          clientIp: ip,
          userAgent,
          eventSourceUrl,
        });
        metaStatus = "sent";
        await col.updateOne(
          { applicationId },
          {
            $set: {
              "metaCapi.status": "sent",
              "metaCapi.sentAt": new Date(),
              "metaCapi.response": {
                events_received: metaResponse.events_received,
                fbtrace_id: metaResponse.fbtrace_id,
              },
            },
          }
        );
      } catch (metaError) {
        console.error("Meta CAPI delivery failed:", metaError.message);
        metaStatus = "failed";
        await col.updateOne(
          { applicationId },
          { $set: { "metaCapi.status": "failed", "metaCapi.lastError": metaError.message } }
        );
      }
    }

    // TODO (SOP Step 8): send acknowledgement to the applicant and a restricted
    // record link to the reviewer here. NOT_READY must never receive a booking URL,
    // and the booking link is only issued after manual approval (Step 5).

    return json(
      { success: true, route, firstName: firstNameOf(answers.fullName), applicationId, eventId, metaStatus },
      201
    );
  } catch (error) {
    console.error("Application POST error:", error);
    return json({ success: false, message: "Server error. Please try again later." }, 500);
  }
}