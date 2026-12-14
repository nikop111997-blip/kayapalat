// lib/applicationSchema.js
// Single source of truth shared by the client form AND the API route:
// option lists, step layout, validation, sanitising and normalising.

const opts = (arr) => arr.map((v) => ({ value: v, label: v }));

// ---------------------------------------------------------------- options
export const ROLE_OPTIONS = opts([
  "Aspiring Wellness Coach",
  "Part-time Wellness Coach",
  "Full-time Wellness Coach",
  "Fitness, Nutrition or Health Professional",
  "Wellness Business Owner / Team Leader",
  "Professional exploring a career in wellness",
]);

export const EXPERIENCE_OPTIONS = opts([
  "Yet to get started",
  "Less than 1 year",
  "1–3 years",
  "3–5 years",
  "5–10 years",
  "More than 10 years",
]);

export const CURRENT_INCOME_OPTIONS = opts([
  "Not earning yet",
  "Below ₹25,000",
  "₹25,000 to below ₹50,000",
  "₹50,000 to below ₹1 lakh",
  "₹1 lakh to below ₹2.5 lakh",
  "₹2.5 lakh to ₹5 lakh",
  "Above ₹5 lakh",
]);

export const TARGET_INCOME_OPTIONS = opts([
  "Below ₹50,000",
  "₹50,000",
  "₹1 lakh",
  "₹2.5 lakh",
  "₹5 lakh",
  "₹10 lakh",
  "Above ₹10 lakh",
]);

export const CHALLENGE_OPTIONS = opts([
  "Getting started",
  "Generating quality leads",
  "Converting prospects into paying clients",
  "Retaining clients and delivering results",
  "Building my personal brand",
  "Building and developing a team",
  "Lack of systems and structure",
  "Lack of confidence, clarity or consistency",
  "Scaling my existing business",
  "Other",
]);
export const MAX_CHALLENGES = 2;

export const FAMILIARITY_OPTIONS = opts([
  "Recently discovered his work",
  "Occasionally watch or read his content",
  "Regularly follow his work",
  "Attended his workshops or training",
  "Been part of his coaching programs or community",
]);

// Q09–Q11 store the letter (A/B/C/D) because the qualification rules key off it.
export const TIMELINE_OPTIONS = [
  { value: "A", label: "Immediately" },
  { value: "B", label: "Within 30 days" },
  { value: "C", label: "Within 90 days" },
  { value: "D", label: "Currently exploring my options" },
];

export const INVEST_OPTIONS = [
  { value: "A", label: "Yes, I am ready and able to invest in my growth." },
  { value: "B", label: "Yes, I am willing and can arrange the investment if the program is right for me." },
  { value: "C", label: "I am interested but not financially ready at the moment." },
  { value: "D", label: "I am only looking for free guidance at this stage." },
];

export const DECISION_OPTIONS = [
  { value: "A", label: "Yes, I make my own decisions" },
  { value: "B", label: "I make financial decisions jointly with my spouse or business partner" },
  { value: "C", label: "I need someone else’s approval before investing" },
];

export const YES_NO = [
  { value: "Yes", label: "Yes" },
  { value: "No", label: "No" },
];

// [country, dial code]. Extend freely – the dropdowns are built from this list.
export const COUNTRIES = [
  ["India", "+91"], ["United States", "+1"], ["Canada", "+1"], ["United Kingdom", "+44"],
  ["United Arab Emirates", "+971"], ["Singapore", "+65"], ["Australia", "+61"], ["New Zealand", "+64"],
  ["Saudi Arabia", "+966"], ["Qatar", "+974"], ["Oman", "+968"], ["Kuwait", "+965"], ["Bahrain", "+973"],
  ["Malaysia", "+60"], ["Nepal", "+977"], ["Sri Lanka", "+94"], ["Bangladesh", "+880"], ["Pakistan", "+92"],
  ["South Africa", "+27"], ["Kenya", "+254"], ["Nigeria", "+234"], ["Germany", "+49"], ["France", "+33"],
  ["Italy", "+39"], ["Spain", "+34"], ["Netherlands", "+31"], ["Ireland", "+353"], ["Switzerland", "+41"],
  ["Hong Kong", "+852"], ["Thailand", "+66"], ["Indonesia", "+62"], ["Philippines", "+63"], ["Other", ""],
];

export const COUNTRY_OPTIONS = COUNTRIES.map(([name]) => ({ value: name, label: name }));

// One entry per dial code, e.g. { value: "+1", label: "+1 United States / Canada" }
export const DIAL_OPTIONS = (() => {
  const map = new Map();
  for (const [name, dial] of COUNTRIES) {
    if (!dial) continue;
    map.set(dial, [...(map.get(dial) || []), name]);
  }
  return [...map.entries()].map(([dial, names]) => ({ value: dial, label: `${dial}  ${names.join(" / ")}` }));
})();

export const dialForCountry = (country) => COUNTRIES.find(([n]) => n === country)?.[1] || "";

// ------------------------------------------------------------------ steps
export const STEPS = [
  { id: "about", label: "About You", fields: ["fullName", "role", "experience"] },
  { id: "income", label: "Income & Goals", fields: ["currentIncome", "targetIncome", "challenges"] },
  { id: "story", label: "Your Story", fields: ["motivation", "familiarity"] },
  { id: "readiness", label: "Readiness", fields: ["timeline", "investReady", "decisionMaker"] },
  {
    id: "online",
    label: "Online Presence",
    fields: ["hasOnline", "profileUrl", "instagram", "facebook", "linkedin", "youtube", "website"],
  },
  { id: "contact", label: "Contact", fields: ["email", "countryCode", "whatsapp", "city", "country", "consent"] },
];

export const FIELD_STEP = Object.fromEntries(STEPS.flatMap((s) => s.fields.map((f) => [f, s.id])));

export const URL_KEYS = ["profileUrl", "instagram", "facebook", "linkedin", "youtube", "website"];

export const INITIAL_ANSWERS = {
  fullName: "",
  role: "",
  experience: "",
  currentIncome: "",
  targetIncome: "",
  challenges: [],
  motivation: "",
  familiarity: "",
  timeline: "",
  investReady: "",
  decisionMaker: "",
  hasOnline: "",
  profileUrl: "",
  instagram: "",
  facebook: "",
  linkedin: "",
  youtube: "",
  website: "",
  email: "",
  countryCode: "+91",
  whatsapp: "",
  city: "",
  country: "",
  consent: false,
  marketingOptIn: false, // separate, optional, never pre-checked
};

const STRING_KEYS = Object.keys(INITIAL_ANSWERS).filter(
  (k) => typeof INITIAL_ANSWERS[k] === "string"
);
const BOOL_KEYS = ["consent", "marketingOptIn"];

// ------------------------------------------------------------- validators
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const inList = (list, v) => list.some((o) => o.value === v);

export function normalizeUrl(v) {
  const t = (v || "").trim();
  if (!t) return "";
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

export function isValidUrl(v) {
  try {
    const u = new URL(normalizeUrl(v));
    return ["http:", "https:"].includes(u.protocol) && /\.[a-z]{2,}$/i.test(u.hostname);
  } catch {
    return false;
  }
}

// Strip formatting, leading zeros, and a duplicated +91 prefix.
export function toNational(dial, num) {
  let n = String(num || "").replace(/\D/g, "").replace(/^0+/, "");
  if (dial === "+91" && n.length > 10 && n.startsWith("91")) n = n.slice(-10);
  return n;
}

export function validatePhone(dial, num) {
  const n = toNational(dial, num);
  if (!n) return "WhatsApp number is required";
  if (dial === "+91") {
    return /^[6-9]\d{9}$/.test(n) ? "" : "Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9";
  }
  return n.length >= 6 && n.length <= 14 ? "" : "Enter a valid phone number";
}

export const firstNameOf = (fullName) => (fullName || "").trim().split(/\s+/)[0] || "";

export function validateAnswers(a = {}) {
  const e = {};
  const pick = (key, list, msg = "Please select an option") => {
    if (!inList(list, a[key])) e[key] = msg;
  };

  const name = (a.fullName || "").trim();
  if (!name) e.fullName = "Please enter your full name";
  else if (!/^\S+\s+\S+/.test(name)) e.fullName = "Please enter your first and last name";

  pick("role", ROLE_OPTIONS);
  pick("experience", EXPERIENCE_OPTIONS);
  pick("currentIncome", CURRENT_INCOME_OPTIONS);
  pick("targetIncome", TARGET_INCOME_OPTIONS);

  const ch = Array.isArray(a.challenges) ? a.challenges : [];
  if (ch.length === 0) e.challenges = "Select at least one challenge";
  else if (ch.length > MAX_CHALLENGES) e.challenges = `Select up to ${MAX_CHALLENGES}`;
  else if (!ch.every((c) => inList(CHALLENGE_OPTIONS, c))) e.challenges = "Invalid selection";

  const why = (a.motivation || "").trim();
  if (why.length < 20) e.motivation = "Please share a little more (at least 20 characters)";

  pick("familiarity", FAMILIARITY_OPTIONS);
  pick("timeline", TIMELINE_OPTIONS);
  pick("investReady", INVEST_OPTIONS);
  pick("decisionMaker", DECISION_OPTIONS);

  if (!inList(YES_NO, a.hasOnline)) {
    e.hasOnline = "Please choose Yes or No";
  } else if (a.hasOnline === "Yes") {
    if (!(a.profileUrl || "").trim()) e.profileUrl = "Please add at least one public profile or website link";
    for (const k of URL_KEYS) {
      if ((a[k] || "").trim() && !isValidUrl(a[k])) e[k] = "Please enter a valid link (e.g. instagram.com/yourname)";
    }
  }

  const email = (a.email || "").trim();
  if (!email) e.email = "Email is required";
  else if (!EMAIL_RE.test(email)) e.email = "Please enter a valid email address";

  if (!DIAL_OPTIONS.some((o) => o.value === a.countryCode)) e.countryCode = "Select a country code";
  const phoneErr = validatePhone(a.countryCode, a.whatsapp);
  if (phoneErr) e.whatsapp = phoneErr;

  if (!(a.city || "").trim()) e.city = "City is required";
  pick("country", COUNTRY_OPTIONS, "Please select your country");
  if (a.consent !== true) e.consent = "Please agree to continue";

  return e;
}

// -------------------------------------------------------- server helpers
// Whitelist + type-check + length-cap. Used for drafts (no strict validation,
// so half-typed emails never bounce an autosave).
export function sanitizeAnswers(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const k of STRING_KEYS) {
    if (typeof raw[k] === "string") out[k] = raw[k].slice(0, k === "motivation" ? 2000 : 300);
  }
  for (const k of BOOL_KEYS) if (typeof raw[k] === "boolean") out[k] = raw[k];
  if (Array.isArray(raw.challenges)) {
    out.challenges = raw.challenges
      .filter((x) => typeof x === "string")
      .slice(0, 10)
      .map((x) => x.slice(0, 100));
  }
  return out;
}

// Final, validated answers -> clean values for storage.
export function normalizeAnswers(a) {
  const out = { ...a };
  for (const k of STRING_KEYS) if (typeof out[k] === "string") out[k] = out[k].trim();
  out.email = out.email.toLowerCase();
  out.whatsapp = toNational(out.countryCode, out.whatsapp);
  out.whatsappE164 = `${out.countryCode}${out.whatsapp}`;

  if (out.hasOnline === "Yes") {
    for (const k of URL_KEYS) out[k] = out[k] ? normalizeUrl(out[k]) : "";
    out.onlineStatus = "Active online";
  } else {
    for (const k of URL_KEYS) out[k] = "";
    out.onlineStatus = "Not active online";
  }
  return out;
}