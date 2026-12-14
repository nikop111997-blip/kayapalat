

export const ROUTES = { QUALIFIED: "QUALIFIED", REVIEW: "REVIEW", NOT_READY: "NOT_READY" };

export const ROUTE_STATUS = {
  QUALIFIED: "Qualified — pending review",
  REVIEW: "Review required",
  NOT_READY: "Not ready",
};

export function getRoute({ investReady: q10, timeline: q09, decisionMaker: q11 }) {
  if (q10 === "C" || q10 === "D") return ROUTES.NOT_READY;
  if (q10 === "B" || q09 === "C" || q09 === "D" || q11 === "B" || q11 === "C") return ROUTES.REVIEW;
  if (q10 === "A" && (q09 === "A" || q09 === "B") && q11 === "A") return ROUTES.QUALIFIED;
  return ROUTES.REVIEW; // anything unexpected goes to a human, never auto-approved
}

// Step 6 applicant-facing endings. No booking link is ever shown here (Step 5).
const hi = (first) => (first ? `Thank you, ${first}!` : "Thank you!");

export const ENDINGS = {
  QUALIFIED: (first) =>
    `${hi(first)} Based on your responses, you could be a good fit for my Wellness Business Coaching Program. My team will review your application and send you a private link to schedule your complimentary strategy call if approved.`,
  REVIEW: (first) =>
    `${hi(first)} I appreciate your interest in working with me. My team will review your application and reach out if this is the right opportunity for you at this stage.`,
  NOT_READY: (first) =>
    `${hi(first)} While this may not be the right time for us to work together, I would love for you to stay connected, continue learning and prepare for the next stage of your journey. You are welcome to apply again when you are ready to invest in your growth.`,
};