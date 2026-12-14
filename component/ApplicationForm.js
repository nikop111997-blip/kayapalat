"use client";


import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { useAutosave } from "@/hooks/useAutosave";
import {
  CHALLENGE_OPTIONS,
  COUNTRY_OPTIONS,
  CURRENT_INCOME_OPTIONS,
  DECISION_OPTIONS,
  DIAL_OPTIONS,
  EXPERIENCE_OPTIONS,
  FAMILIARITY_OPTIONS,
  FIELD_STEP,
  INITIAL_ANSWERS,
  INVEST_OPTIONS,
  MAX_CHALLENGES,
  ROLE_OPTIONS,
  STEPS,
  TARGET_INCOME_OPTIONS,
  TIMELINE_OPTIONS,
  YES_NO,
  dialForCountry,
  firstNameOf,
  validateAnswers,
} from "@/lib/applicationSchema";
import { ENDINGS } from "@/lib/qualification";
import {
  Checkbox,
  CheckboxCards,
  CheckIcon,
  Dropdown,
  FieldError,
  FieldShell,
  RadioCards,
  Segmented,
  TextArea,
  TextField,
  cx,
} from "../component/Fields";

const STORAGE_KEY = "wbc_application_id";

const STEP_COPY = [
  { title: () => "Let’s start with you", subtitle: "A few quick details so we can personalise your application." },
  {
    title: (f) => (f ? `Nice to meet you, ${f}.` : "Tell us where you are today"),
    subtitle: "Where your wellness business is today, and where you want it to go in the next 12 months.",
  },
  {
    title: (f) => (f ? `Why Ajay, ${f}?` : "Why work with Ajay?"),
    subtitle: "Your story matters more than your numbers. We read every answer.",
  },
  { title: () => "Let’s check your readiness", subtitle: "Honest answers help us respect your time and ours." },
  { title: () => "Where can we find you online?", subtitle: "Public links only. Never share passwords or private account access." },
  { title: (f) => (f ? `Last step, ${f}.` : "Last step"), subtitle: "How should we reach you about your application?" },
];

const slide = {
  enter: (d) => ({ opacity: 0, x: d * 32 }),
  center: { opacity: 1, x: 0 },
  exit: (d) => ({ opacity: 0, x: d * -32 }),
};

function newId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = crypto.getRandomValues(new Uint8Array(1))[0] % 16;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function readTracking() {
  const p = new URLSearchParams(window.location.search);
  const cookie = (n) => document.cookie.split("; ").find((r) => r.startsWith(`${n}=`))?.split("=")[1] || null;
  const fbclid = p.get("fbclid");
  return {
    utm_source: p.get("utm_source"),
    utm_medium: p.get("utm_medium"),
    utm_campaign: p.get("utm_campaign"),
    utm_term: p.get("utm_term"),
    utm_content: p.get("utm_content"),
    fbclid,
    fbp: cookie("_fbp"),
    fbc: cookie("_fbc") || (fbclid ? `fb.1.${Date.now()}.${fbclid}` : null),
    referrer: document.referrer || null,
  };
}

// ------------------------------------------------------------- small bits
function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 10h11M11 5.5l4.5 4.5-4.5 4.5" />
    </svg>
  );
}

function SpinnerIcon({ className = "h-6 w-6" }) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      className={className}
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <line key={i} x1="12" y1="3" x2="12" y2="6.5" opacity={0.35 + (i / 8) * 0.65} transform={`rotate(${i * 45} 12 12)`} />
      ))}
    </motion.svg>
  );
}

function StepIcon({ state, n }) {
  if (state === "done") {
    return (
      <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">
        <CheckIcon className="h-3.5 w-3.5" />
      </motion.span>
    );
  }
  if (state === "current") return <SpinnerIcon className="h-6 w-6 text-[#042D62]" />;
  return (
    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-[11px] font-medium text-slate-600 shadow-sm">
      {n}
    </span>
  );
}

function SaveStatus({ status, savedAt, onRetry }) {
  const time = savedAt ? savedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";
  return (
    <div aria-live="polite" className="flex items-center gap-2 text-xs text-slate-500">
      {status === "pending" && (<><span className="h-2 w-2 rounded-full bg-amber-400" /> Unsaved changes · autosaving…</>)}
      {status === "saving" && (<><SpinnerIcon className="h-3.5 w-3.5 text-slate-400" /> Saving…</>)}
      {status === "saved" && (<><span className="text-emerald-600"><CheckIcon className="h-3.5 w-3.5" /></span> Saved {time}</>)}
      {status === "error" && (
        <>
          <span className="h-2 w-2 rounded-full bg-red-500" /> Couldn’t save.
          <button type="button" onClick={onRetry} className="font-medium text-[#042D62] underline underline-offset-2">Retry</button>
        </>
      )}
      {status === "idle" && <span className="text-slate-400">Progress saves automatically</span>}
    </div>
  );
}

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-sky-100/70 blur-3xl" />
      <div className="absolute -bottom-40 -left-24 h-[460px] w-[460px] rounded-full bg-pink-100/70 blur-3xl" />
      <div className="absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-[#FFCC00]/10 blur-3xl" />
    </div>
  );
}

// -------------------------------------------------------------- component
export default function ApplicationForm({
  endpoint = "/api/application",
  privacyUrl = "/privacy",
  brandName = "Wellness Business Coaching",
}) {
  const [phase, setPhase] = useState("loading"); // loading | welcome | form | done
  const [answers, setAnswers] = useState(INITIAL_ANSWERS);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [touched, setTouched] = useState({});
  const [attempted, setAttempted] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState(null); // { route, firstName }
  const [applicationId, setApplicationId] = useState(null);

  const idRef = useRef(null);
  const trackingRef = useRef({});
  const shake = useAnimationControls();

  const errors = useMemo(() => validateAnswers(answers), [answers]);
  const first = firstNameOf(answers.fullName);
  const stepValid = (i) => STEPS[i].fields.every((f) => !errors[f]);
  const err = (key) => (touched[key] || attempted[FIELD_STEP[key]] ? errors[key] || "" : "");

  // ------------------------------------------------------------ autosave
  const save = useCallback(
    async ({ answers: a, step: s }, opts = {}) => {
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: idRef.current, step: s, answers: a, tracking: trackingRef.current }),
        keepalive: !!opts.keepalive,
      });
      if (res.status === 409) return; // already submitted elsewhere – nothing to save
      if (!res.ok) throw new Error("Save failed");
    },
    [endpoint]
  );

  const autosaveValue = useMemo(() => ({ answers, step }), [answers, step]);
  const autosave = useAutosave({ value: autosaveValue, onSave: save, delay: 5000, enabled: phase === "form" });

  // -------------------------------------------------------- load / resume
  useEffect(() => {
    trackingRef.current = readTracking();
    let id = null;
    try {
      id = localStorage.getItem(STORAGE_KEY);
    } catch {}

    if (!id) {
      id = newId();
      try {
        localStorage.setItem(STORAGE_KEY, id);
      } catch {}
      idRef.current = id;
      setApplicationId(id);
      setPhase("welcome");
      return undefined;
    }

    idRef.current = id;
    setApplicationId(id);
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${endpoint}?id=${id}`, { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (data.found && data.submitted) {
          setResult({ route: data.route, firstName: data.firstName });
          setPhase("done");
          return;
        }
        if (data.found && data.answers && Object.keys(data.answers).length) {
          const merged = { ...INITIAL_ANSWERS, ...data.answers };
          const s = Math.min(Math.max(Number(data.currentStep) || 0, 0), STEPS.length - 1);
          setAnswers(merged);
          setStep(s);
          autosave.markSaved({ answers: merged, step: s });
          setPhase("form");
          return;
        }
      } catch {}
      if (!cancelled) setPhase("welcome");
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  // ------------------------------------------------------------- helpers
  const setField = (key, value) => setAnswers((a) => ({ ...a, [key]: value }));
  const blur = (key) => () => setTouched((t) => ({ ...t, [key]: true }));

  const goTo = (i) => {
    if (i === step || i < 0 || i >= STEPS.length) return;
    setDirection(i > step ? 1 : -1);
    setStep(i);
    autosave.saveNow({ answers, step: i }); // save on every step change
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToError = () =>
    setTimeout(() => document.querySelector('[data-error="true"]')?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);

  const submit = async () => {
    setSubmitting(true);
    setSubmitError("");
    await autosave.saveNow(); // flush any pending draft first (best effort)
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: idRef.current, answers, tracking: trackingRef.current }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 409) {
        const r = await fetch(`${endpoint}?id=${idRef.current}`, { cache: "no-store" }).then((x) => x.json());
        setResult({ route: r.route, firstName: r.firstName });
        setPhase("done");
        return;
      }
      if (!res.ok) {
        if (data.errors) {
          setAttempted(Object.fromEntries(STEPS.map((s) => [s.id, true])));
          const bad = STEPS.findIndex((s) => s.fields.some((f) => data.errors[f]));
          if (bad >= 0) goTo(bad);
          scrollToError();
        }
        setSubmitError(data.message || "Something went wrong. Please try again.");
        return;
      }
      setResult({ route: data.route, firstName: data.firstName });
      setPhase("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setSubmitError("Network error. Your answers are saved — please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const next = () => {
    const s = STEPS[step];
    if (s.fields.some((f) => errors[f])) {
      setAttempted((a) => ({ ...a, [s.id]: true }));
      shake.start({ x: [0, -7, 7, -4, 4, 0], transition: { duration: 0.35 } });
      scrollToError();
      return;
    }
    if (step < STEPS.length - 1) goTo(step + 1);
    else submit();
  };

  const startOver = () => {
    const id = newId();
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {}
    idRef.current = id;
    setApplicationId(id);
    setAnswers(INITIAL_ANSWERS);
    autosave.markSaved({ answers: INITIAL_ANSWERS, step: 0 });
    setStep(0);
    setTouched({});
    setAttempted({});
    setResult(null);
    setPhase("welcome");
  };

  // ------------------------------------------------------------ step UIs
  const renderStep = () => {
    switch (STEPS[step].id) {
      case "about":
        return (
          <>
            <FieldShell index="01" label="What’s your full name?" htmlFor="fullName" error={err("fullName")}>
              <TextField id="fullName" value={answers.fullName} onChange={(v) => setField("fullName", v)} onBlur={blur("fullName")} error={err("fullName")} placeholder="First and last name" autoComplete="name" />
            </FieldShell>
            <FieldShell index="02" label="Which of the following best describes you right now?" htmlFor="role" error={err("role")}>
              <Dropdown id="role" options={ROLE_OPTIONS} value={answers.role} onChange={(v) => setField("role", v)} error={err("role")} />
            </FieldShell>
            <FieldShell index="03" label="How long have you been in the wellness industry?" htmlFor="experience" error={err("experience")}>
              <Dropdown id="experience" options={EXPERIENCE_OPTIONS} value={answers.experience} onChange={(v) => setField("experience", v)} error={err("experience")} />
            </FieldShell>
          </>
        );

      case "income":
        return (
          <>
            <FieldShell
              index="04"
              label="What is your current average monthly income from your wellness business?"
              hint="Your personal earnings from the business, not gross sales. International applicants: please pick the approximate INR equivalent."
              htmlFor="currentIncome"
              error={err("currentIncome")}
            >
              <Dropdown id="currentIncome" options={CURRENT_INCOME_OPTIONS} value={answers.currentIncome} onChange={(v) => setField("currentIncome", v)} error={err("currentIncome")} />
            </FieldShell>
            <FieldShell index="05" label="What monthly income would you like to achieve through your wellness business over the next 12 months?" htmlFor="targetIncome" error={err("targetIncome")}>
              <Dropdown id="targetIncome" options={TARGET_INCOME_OPTIONS} value={answers.targetIncome} onChange={(v) => setField("targetIncome", v)} error={err("targetIncome")} />
            </FieldShell>
            <FieldShell index="06" label="What is the biggest challenge holding you back?" hint={`Choose up to ${MAX_CHALLENGES}.`} error={err("challenges")}>
              <CheckboxCards options={CHALLENGE_OPTIONS} value={answers.challenges} onChange={(v) => setField("challenges", v)} max={MAX_CHALLENGES} />
            </FieldShell>
          </>
        );

      case "story":
        return (
          <>
            <FieldShell
              index="07"
              label="Why do you want to work with Ajay Sethi, and what would you like to achieve through his mentorship?"
              hint="Tell us about your aspirations and why they matter to you."
              htmlFor="motivation"
              error={err("motivation")}
            >
              <TextArea id="motivation" value={answers.motivation} onChange={(v) => setField("motivation", v)} onBlur={blur("motivation")} error={err("motivation")} placeholder="Share your story…" />
            </FieldShell>
            <FieldShell index="08" label="How familiar are you with Ajay Sethi’s work?" error={err("familiarity")}>
              <RadioCards options={FAMILIARITY_OPTIONS} value={answers.familiarity} onChange={(v) => setField("familiarity", v)} />
            </FieldShell>
          </>
        );

      case "readiness":
        return (
          <>
            <div className="rounded-xl border border-[#FFCC00]/60 bg-[#FFCC00]/10 px-4 py-3 text-sm leading-relaxed text-slate-700">
              <span className="font-semibold text-[#042D62]">Good to know:</span> annual coaching and mentorship starts at{" "}
              <span className="font-semibold">US$1,000</span>. The strategy call is complimentary, and no payment is required to apply.
            </div>
            <FieldShell index="09" label="How soon are you looking to take your wellness business to the next level?" error={err("timeline")}>
              <RadioCards options={TIMELINE_OPTIONS} value={answers.timeline} onChange={(v) => setField("timeline", v)} />
            </FieldShell>
            <FieldShell
              index="10"
              label="Are you ready to invest in your growth?"
              hint="My annual coaching and mentorship programs starts at US$1,000. If we both feel that working together is a good fit, are you willing and financially prepared to make this investment?"
              error={err("investReady")}
            >
              <RadioCards options={INVEST_OPTIONS} value={answers.investReady} onChange={(v) => setField("investReady", v)} />
            </FieldShell>
            <FieldShell index="11" label="Are you in a position to make your own decision about investing in a coaching program?" error={err("decisionMaker")}>
              <RadioCards options={DECISION_OPTIONS} value={answers.decisionMaker} onChange={(v) => setField("decisionMaker", v)} />
            </FieldShell>
          </>
        );

      case "online": {
        const link = (key, label, ph, required = false) => (
          <FieldShell key={key} label={label} htmlFor={key} required={required} error={err(key)}>
            <TextField id={key} type="url" inputMode="url" autoCapitalize="none" value={answers[key]} onChange={(v) => setField(key, v)} onBlur={blur(key)} error={err(key)} placeholder={ph} />
          </FieldShell>
        );
        return (
          <>
            <FieldShell index="12" label="Do you have an active social media profile or website?" error={err("hasOnline")}>
              <Segmented options={YES_NO} value={answers.hasOnline} onChange={(v) => setField("hasOnline", v)} />
            </FieldShell>
            <AnimatePresence initial={false} mode="wait">
              {answers.hasOnline === "Yes" && (
                <motion.div key="yes" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="-mx-1 overflow-hidden px-1">
                  <div className="space-y-5 pb-1 pt-1">
                    {link("profileUrl", "Your main public profile or website", "instagram.com/yourname", true)}
                    <p className="text-sm text-slate-500">Optionally add more links:</p>
                    {link("instagram", "Instagram", "instagram.com/yourname")}
                    {link("facebook", "Facebook", "facebook.com/yourpage")}
                    {link("linkedin", "LinkedIn", "linkedin.com/in/yourname")}
                    {link("youtube", "YouTube", "youtube.com/@yourchannel")}
                    {link("website", "Website", "yourwebsite.com")}
                  </div>
                </motion.div>
              )}
              {answers.hasOnline === "No" && (
                <motion.p key="no" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-600">
                  No problem. We’ll note “Not active online”. It won’t count against your application.
                </motion.p>
              )}
            </AnimatePresence>
          </>
        );
      }

      case "contact":
        return (
          <>
            <FieldShell index="13" label="What’s the best way to reach you?" htmlFor="email" error={err("email")}>
              <TextField id="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={answers.email} onChange={(v) => setField("email", v)} onBlur={blur("email")} error={err("email")} placeholder="you@example.com" />
            </FieldShell>
            <FieldShell label="WhatsApp number" htmlFor="whatsapp" error={err("whatsapp") || err("countryCode")}>
              <div className="flex gap-2">
                <Dropdown
                  id="countryCode"
                  className="w-32 shrink-0"
                  options={DIAL_OPTIONS}
                  value={answers.countryCode}
                  onChange={(v) => setField("countryCode", v)}
                  buttonLabel={(o) => o.value}
                  searchable
                  error={err("countryCode")}
                />
                <div className="flex-1">
                  <TextField id="whatsapp" type="tel" inputMode="tel" autoComplete="tel-national" value={answers.whatsapp} onChange={(v) => setField("whatsapp", v)} onBlur={blur("whatsapp")} error={err("whatsapp")} placeholder="98765 43210" />
                </div>
              </div>
            </FieldShell>
            <div className="grid gap-5 sm:grid-cols-2">
              <FieldShell label="City" htmlFor="city" error={err("city")}>
                <TextField id="city" autoComplete="address-level2" value={answers.city} onChange={(v) => setField("city", v)} onBlur={blur("city")} error={err("city")} placeholder="Jaipur" />
              </FieldShell>
              <FieldShell label="Country" htmlFor="country" error={err("country")}>
                <Dropdown
                  id="country"
                  options={COUNTRY_OPTIONS}
                  value={answers.country}
                  searchable
                  error={err("country")}
                  onChange={(v) => {
                    setField("country", v);
                    const dial = dialForCountry(v);
                    if (dial) setField("countryCode", dial);
                  }}
                />
              </FieldShell>
            </div>

            <div data-error={err("consent") ? "true" : undefined} className="space-y-3 pt-1">
              <Checkbox id="consent" checked={answers.consent} onChange={(v) => setField("consent", v)} error={!!err("consent")}>
                I agree to be contacted about my application and appointment. I have read the{" "}
                <a href={privacyUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[#042D62] underline underline-offset-2">
                  privacy notice
                </a>
                .
              </Checkbox>
              <FieldError>{err("consent")}</FieldError>
              <Checkbox id="marketingOptIn" checked={answers.marketingOptIn} onChange={(v) => setField("marketingOptIn", v)}>
                <span className="text-slate-500">(Optional)</span> Send me tips, updates and offers about wellness business coaching.
              </Checkbox>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  // --------------------------------------------------------------- layout
  const isLast = step === STEPS.length - 1;
  const copy = STEP_COPY[step];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#fafafa] font-sans text-slate-900 antialiased">
      <Backdrop />

      {phase === "form" && (
        <div className="fixed inset-x-0 top-0 z-30 h-1 bg-slate-200/60">
          <motion.div className="h-full bg-[#FFCC00]" animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }} transition={{ duration: 0.4, ease: "easeOut" }} />
        </div>
      )}

      <header className="relative z-10 flex items-center justify-between px-5 py-5 md:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#042D62]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFCC00]" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-[#042D62]">{brandName}</span>
        </div>
        {phase === "form" && (
          <div className="md:hidden">
            <SaveStatus status={autosave.status} savedAt={autosave.savedAt} onRetry={() => autosave.saveNow()} />
          </div>
        )}
      </header>

      {phase === "loading" && (
        <div className="relative z-10 flex h-[60vh] items-center justify-center text-[#042D62]">
          <SpinnerIcon className="h-7 w-7" />
        </div>
      )}

      {/* ---------------------------------------------------- welcome */}
      {phase === "welcome" && (
        <motion.main initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center px-5 pb-16">
          <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-[#042D62]/15 bg-white px-3 py-1 text-xs font-medium text-[#042D62]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FFCC00]" /> Complimentary · Private · By application
          </span>
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 md:text-5xl">Build a Thriving Wellness Coaching Business.</h1>
          <p className="mt-4 text-lg text-slate-600">Turn your passion for wellness into a profitable, purposeful and sustainable business.</p>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-500">
            This complimentary private strategy call is for aspiring and existing wellness coaches who are serious about accelerating their personal, professional and financial growth. Complete this short application to help us determine whether we are a good fit to work together.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <motion.button whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }} onClick={() => setPhase("form")} className="inline-flex items-center gap-2 rounded-lg bg-[#042D62] px-6 py-3 text-[15px] font-medium text-white shadow-sm outline-none focus-visible:ring-4 focus-visible:ring-[#FFCC00]/60">
              Apply for a Strategy Call <ArrowIcon />
            </motion.button>
            <span className="text-sm text-slate-500">Allow approximately 4–6 minutes.</span>
          </div>
          <p className="mt-6 text-xs leading-relaxed text-slate-400">
            The call is complimentary. It is not a free coaching session or a commitment to purchase. Your progress is saved automatically as you go.
          </p>
        </motion.main>
      )}

      {/* ------------------------------------------------------- form */}
      {phase === "form" && (
        <div className="relative z-10 flex w-full flex-col md:min-h-[calc(100vh-84px)] md:flex-row">
          {/* mobile stepper */}
          <nav aria-label="Application steps" className="-mt-1 mb-4 overflow-x-auto px-5 md:hidden">
            <ol className="flex gap-2 pb-1">
              {STEPS.map((s, i) => {
                const current = i === step;
                const done = !current && stepValid(i);
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      aria-current={current ? "step" : undefined}
                      className={cx(
                        "flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                        current ? "border-[#042D62] bg-[#042D62] text-white" : done ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-600"
                      )}
                    >
                      {done ? <CheckIcon className="h-3 w-3" /> : <span>{i + 1}</span>}
                      {s.label}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* desktop sidebar */}
          <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-20 md:flex md:w-72 md:flex-col md:justify-center md:pl-8">
            <nav aria-label="Application steps">
              <p className="mb-5 text-[15px] text-slate-500">Application Steps</p>
              <ol>
                {STEPS.map((s, i) => {
                  const state = i === step ? "current" : stepValid(i) ? "done" : "todo";
                  return (
                    <li key={s.id} className="relative pb-5 last:pb-0">
                      {i < STEPS.length - 1 && <span className="absolute left-3 top-8 h-[calc(100%-26px)] w-px bg-slate-200" aria-hidden />}
                      <button
                        type="button"
                        onClick={() => goTo(i)}
                        aria-current={state === "current" ? "step" : undefined}
                        className="group flex items-center gap-4 rounded-md text-left outline-none focus-visible:ring-4 focus-visible:ring-[#042D62]/15"
                      >
                        <StepIcon state={state} n={i + 1} />
                        <span className={cx("text-[15px] transition-colors", state === "current" ? "font-medium text-[#042D62]" : "text-slate-700 group-hover:text-slate-900")}>{s.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
            <div className="mt-10">
              <SaveStatus status={autosave.status} savedAt={autosave.savedAt} onRetry={() => autosave.saveNow()} />
            </div>
          </aside>

          {/* content */}
          <main className="flex flex-1 items-start justify-center px-5 pb-20 pt-2 md:ml-72 md:items-center md:px-10 md:pt-0">
            <div className="w-full max-w-[520px]">
              <AnimatePresence mode="wait" custom={direction} initial={false}>
                <motion.div key={step} custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: "easeOut" }}>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#042D62]/60">
                    Step {step + 1} of {STEPS.length}
                  </p>
                  <h1 className="text-[30px] font-semibold leading-[1.15] tracking-tight text-slate-900 md:text-[34px]">{copy.title(first)}</h1>
                  <p className="mt-3 text-[15px] leading-relaxed text-slate-500">{copy.subtitle}</p>

                  <form
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      next();
                    }}
                    className="mt-8 space-y-7"
                  >
                    {renderStep()}

                    <motion.div animate={shake} className="flex items-center gap-3 pt-2">
                      {step > 0 && (
                        <button type="button" onClick={() => goTo(step - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
                          Back
                        </button>
                      )}
                      <motion.button
                        type="submit"
                        disabled={submitting}
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#042D62] px-5 py-2.5 text-sm font-medium text-white shadow-sm outline-none transition focus-visible:ring-4 focus-visible:ring-[#FFCC00]/60 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isLast ? (submitting ? "Submitting…" : "Submit Application") : "Continue"}
                        {!submitting && <ArrowIcon />}
                      </motion.button>
                    </motion.div>

                    {submitError && (
                      <p role="alert" className="text-sm text-red-600">
                        {submitError}
                      </p>
                    )}
                  </form>
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </div>
      )}

      {/* --------------------------------------------------------- done */}
      {phase === "done" && result && (
        <motion.main initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-5 pb-16 text-center">
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }} className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFCC00]">
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="#042D62" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.3, duration: 0.4 }} />
            </svg>
          </motion.span>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Application received</h1>
          <p className="mt-4 text-[16px] leading-relaxed text-slate-600">{(ENDINGS[result.route] || ENDINGS.REVIEW)(result.firstName)}</p>
          {applicationId && <p className="mt-6 text-xs text-slate-400">Reference: {applicationId.slice(0, 8).toUpperCase()}</p>}
          {result.route === "NOT_READY" && (
            <button type="button" onClick={startOver} className="mt-6 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              Start a new application
            </button>
          )}
        </motion.main>
      )}
    </div>
  );
}