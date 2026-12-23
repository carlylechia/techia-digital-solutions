/**
 * Deterministic, explainable lead scoring.
 *
 * The public client may send a score, but the server never trusts it: the
 * score and evidence stored on the lead are computed here from validated
 * fields and the submitted conversation content.
 *
 * Design rules:
 * - Contactability is required for HOT. Enthusiasm alone can never make a HOT
 *   lead.
 * - Every point is attributable to a named signal stored on the lead so an
 *   admin can audit why a lead was ranked.
 * - Budget, timeline and purchase intent are only credited when the visitor
 *   actually supplied them; the model cannot invent them.
 */

export type LeadScore = "HOT" | "WARM" | "COLD";

export type LeadScoreEvidence = {
  signal: string;
  points: number;
  detail?: string;
};

export type LeadScoringInput = {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  companyName?: string | null;
  industry?: string | null;
  serviceInterest?: string | null;
  budgetRange?: string | null;
  timeline?: string | null;
  projectSummary?: string | null;
  /** Visitor messages, newest last, used for intent signals. */
  messages?: string[];
  /** Course/pack purchase is a concrete intent signal from the Academy flow. */
  isCoursePurchase?: boolean;
};

export type LeadScoringResult = {
  score: LeadScore;
  points: number;
  evidence: LeadScoreEvidence[];
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const CONSULTATION_KEYWORDS = [
  "consultation",
  "consult",
  "call",
  "meeting",
  "demo",
  "demonstration",
  "appointment",
  "rendez-vous",
  "rappel",
  "discuss",
  "discuter",
];

const PROPOSAL_KEYWORDS = [
  "proposal",
  "quote",
  "quotation",
  "estimate",
  "devis",
  "budget",
  "rfp",
  "tender",
  "brief",
];

const PURCHASE_KEYWORDS = [
  "buy",
  "purchase",
  "checkout",
  "pay",
  "order",
  "acheter",
  "commander",
  "payer",
  "paiement",
  "subscribe",
  "abonner",
];

const URGENCY_KEYWORDS = [
  "urgent",
  "asap",
  "this month",
  "this week",
  "immediately",
  "des que possible",
  "dès que possible",
  "cette semaine",
  "ce mois",
];

function normalize(value: string | null | undefined) {
  return (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function hasAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(normalize(keyword)));
}

function parseBudgetSignals(budgetRange: string | null | undefined) {
  if (!budgetRange) return null;
  const text = budgetRange.trim();
  if (!text) return null;

  // Extract the largest number so "250,000 - 500,000 FCFA" ranks by ceiling.
  const numbers = text
    .replace(/[^\d.,]/g, " ")
    .split(/\s+/)
    .map((chunk) => Number(chunk.replace(/[.,]/g, "")))
    .filter((value) => Number.isFinite(value) && value > 0);

  const amount = numbers.length ? Math.max(...numbers) : 0;
  if (amount >= 1_000_000) return { tier: "high" as const, amount };
  if (amount >= 250_000) return { tier: "mid" as const, amount };
  return { tier: "stated" as const, amount };
}

function hasGenericService(value: string) {
  const normalized = normalize(value);
  return (
    !normalized ||
    normalized === "general" ||
    normalized === "digital services" ||
    normalized === "not specified" ||
    normalized === "other"
  );
}

function hasSpecificTimeline(value: string | null | undefined) {
  if (!value) return false;
  const normalized = normalize(value).trim();
  if (!normalized) return false;
  return !["not sure", "unsure", "flexible", "no timeline", "pas sur", "a definir"].includes(
    normalized,
  );
}

export function scoreLead(input: LeadScoringInput): LeadScoringResult {
  const evidence: LeadScoreEvidence[] = [];
  const add = (signal: string, points: number, detail?: string) => {
    if (points <= 0) return;
    evidence.push({ signal, points, ...(detail ? { detail } : {}) });
  };

  const email = input.email?.trim() || "";
  const phone = (input.phone || "").replace(/[^\d+]/g, "");
  const name = input.name?.trim() || "";
  const company = input.companyName?.trim() || "";
  const summary = input.projectSummary?.trim() || "";
  const service = input.serviceInterest?.trim() || "";
  const messagesText = normalize((input.messages || []).join(" \n "));
  const summaryText = normalize(summary);
  const combined = `${summaryText} ${messagesText}`.trim();

  const validEmail = EMAIL_RE.test(email);
  const validPhone = phone.replace(/\D/g, "").length >= 7;
  const hasContactChannel = validEmail || validPhone;

  if (validEmail) add("valid_email", 15, "A valid email address was supplied.");
  if (validPhone) add("valid_phone", 6, "A phone number was supplied.");
  if (name) add("name_supplied", 4);

  if (!hasGenericService(service)) {
    add("service_identified", 8, `Service interest: ${service.slice(0, 80)}`);
  }

  if (summary.length >= 40) {
    add("stated_need", 10, "The visitor described a concrete need.");
  } else if (summary.length >= 10) {
    add("stated_need_short", 4);
  }

  if (company) add("company_context", 5);
  if (input.industry?.trim()) add("industry_context", 4);
  if (
    combined.includes("business") ||
    combined.includes("company") ||
    combined.includes("entreprise") ||
    combined.includes("societe") ||
    combined.includes("pme")
  ) {
    add("business_context", 4);
  }

  const budget = parseBudgetSignals(input.budgetRange);
  if (budget) {
    if (budget.tier === "high") add("budget_high", 16, input.budgetRange || undefined);
    else if (budget.tier === "mid") add("budget_mid", 12, input.budgetRange || undefined);
    else add("budget_stated", 8, input.budgetRange || undefined);
  }

  if (hasSpecificTimeline(input.timeline)) {
    add("timeline", 10, input.timeline || undefined);
  }

  if (input.isCoursePurchase) {
    add("course_purchase_intent", 14, "A specific course or pack was selected.");
  }
  if (hasAny(combined, CONSULTATION_KEYWORDS)) add("consultation_intent", 8);
  if (hasAny(combined, PROPOSAL_KEYWORDS)) add("proposal_intent", 8);
  if (hasAny(combined, PURCHASE_KEYWORDS)) add("purchase_intent", 10);
  if (hasAny(combined, URGENCY_KEYWORDS)) add("urgency", 5);

  const points = evidence.reduce((total, item) => total + item.points, 0);

  // Contactability gate: without a way to reach the visitor a lead stays WARM
  // at most, regardless of how enthusiastic the conversation sounds.
  let score: LeadScore;
  if (hasContactChannel && points >= 60) score = "HOT";
  else if (points >= 28 || (hasContactChannel && points >= 20)) score = "WARM";
  else score = "COLD";

  if (!hasContactChannel && score === "HOT") score = "WARM";

  return { score, points, evidence };
}
