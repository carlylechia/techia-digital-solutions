import type { Locale } from "@/content/site";
import { COURSE_QUICK_ACTIONS, INTRO_MESSAGE, QUICK_ACTIONS } from "./prompts";

/**
 * Validated conversation modes for the single teChia AI Growth Agent backend.
 *
 * Every entry point (floating widget, /ai-consultant, welcome card, exit
 * prompt, contextual prompt, active directive) uses the same endpoint and the
 * same OpenAI integration; the mode only changes instructions, history depth
 * and output budget. The server always normalises the value and never treats a
 * client-supplied mode as a permission.
 */
export const AI_ENGAGEMENT_MODES = [
  "CONSULTANT",
  "WELCOME",
  "EXIT_INTENT",
  "PAGE_ASSIST",
  "SERVICE_DISCOVERY",
  "LEAD_QUALIFICATION",
  "ACADEMY",
] as const;

export type AIEngagementMode = (typeof AI_ENGAGEMENT_MODES)[number];

export type ModeLimits = {
  /** Upper bound for the completion, always capped by AI_CONFIG.maxOutputTokens. */
  maxOutputTokens: number;
  /** How many prior turns are sent back to the model. */
  maxHistory: number;
  /** Short human label shown in admin analytics. */
  label: { en: string; fr: string };
};

export const ENGAGEMENT_MODE_CONFIG: Record<AIEngagementMode, ModeLimits> = {
  CONSULTANT: {
    maxOutputTokens: 500,
    maxHistory: 6,
    label: { en: "AI consultant", fr: "Consultant IA" },
  },
  WELCOME: {
    maxOutputTokens: 220,
    maxHistory: 2,
    label: { en: "Welcome prompt", fr: "Message de bienvenue" },
  },
  EXIT_INTENT: {
    maxOutputTokens: 220,
    maxHistory: 4,
    label: { en: "Exit-intent conversation", fr: "Conversation de sortie" },
  },
  PAGE_ASSIST: {
    maxOutputTokens: 320,
    maxHistory: 4,
    label: { en: "Page assistance", fr: "Aide contextuelle" },
  },
  SERVICE_DISCOVERY: {
    maxOutputTokens: 400,
    maxHistory: 6,
    label: { en: "Service discovery", fr: "Découverte de services" },
  },
  LEAD_QUALIFICATION: {
    maxOutputTokens: 350,
    maxHistory: 6,
    label: { en: "Lead qualification", fr: "Qualification de prospect" },
  },
  ACADEMY: {
    maxOutputTokens: 500,
    maxHistory: 6,
    label: { en: "Academy advisor", fr: "Conseiller Academy" },
  },
};

export function normalizeEngagementMode(value: unknown): AIEngagementMode {
  if (typeof value !== "string") return "CONSULTANT";
  const normalized = value.trim().toUpperCase();
  return (AI_ENGAGEMENT_MODES as readonly string[]).includes(normalized)
    ? (normalized as AIEngagementMode)
    : "CONSULTANT";
}

export function isAcademyMode(mode: AIEngagementMode) {
  return mode === "ACADEMY";
}

const MODE_INTROS: Record<AIEngagementMode, { en: string; fr: string }> = {
  CONSULTANT: {
    en: INTRO_MESSAGE,
    fr: "Bonjour, je suis l’Agent de Croissance IA de teChia. Je peux vous aider à choisir la bonne solution digitale, demander une démonstration ou préparer un brief de projet. Que souhaitez-vous construire ou améliorer ?",
  },
  WELCOME: {
    en: "Welcome to teChia Digital Solutions. We’re here to help you make better use of digital technology. What would you like to work on today?",
    fr: "Bienvenue chez teChia Digital Solutions. Nous sommes là pour vous aider à mieux tirer parti du digital. Sur quoi souhaitez-vous travailler aujourd’hui ?",
  },
  EXIT_INTENT: {
    en: "Before you go, is there anything we can help you figure out? I can explain a service, suggest a direction or point you to the right page.",
    fr: "Avant de partir, puis-je vous aider à clarifier quelque chose ? Je peux expliquer un service, suggérer une direction ou vous orienter vers la bonne page.",
  },
  PAGE_ASSIST: {
    en: "I’m here if you’d like help with this page. What are you trying to understand or decide?",
    fr: "Je suis là si vous souhaitez de l’aide sur cette page. Que cherchez-vous à comprendre ou à décider ?",
  },
  SERVICE_DISCOVERY: {
    en: "Let’s find the right service for your situation. What is the business problem you want to solve?",
    fr: "Trouvons le service adapté à votre situation. Quel problème d’entreprise souhaitez-vous résoudre ?",
  },
  LEAD_QUALIFICATION: {
    en: "I can help scope your project. Tell me what you’re planning and I’ll ask a few useful questions.",
    fr: "Je peux vous aider à cadrer votre projet. Dites-moi ce que vous prévoyez et je poserai quelques questions utiles.",
  },
  ACADEMY: {
    en: "I can help you choose a course or pack from teChia Digital Academy. What would you like to learn, and what is your current level?",
    fr: "Je peux vous aider à choisir un cours ou un pack de la teChia Digital Academy. Que souhaitez-vous apprendre, et quel est votre niveau actuel ?",
  },
};

const WELCOME_QUICK_ACTIONS_EN = [
  "Grow my business",
  "Improve my online presence",
  "Build a website or digital platform",
  "Automate business operations",
  "Explore AI solutions",
  "Develop new digital skills",
  "Speak with the teChia team",
] as const;

const WELCOME_QUICK_ACTIONS_FR = [
  "Développer mon entreprise",
  "Améliorer ma présence en ligne",
  "Créer un site ou une plateforme digitale",
  "Automatiser mes opérations",
  "Explorer les solutions IA",
  "Développer de nouvelles compétences",
  "Échanger avec l’équipe teChia",
] as const;

const EXIT_QUICK_ACTIONS_EN = [
  "I’m still exploring my options",
  "I need help choosing the right service",
  "I have questions about pricing",
  "I need more information before deciding",
  "I’m interested but not ready yet",
  "I couldn’t find what I was looking for",
] as const;

const EXIT_QUICK_ACTIONS_FR = [
  "J’explore encore les options",
  "J’ai besoin d’aide pour choisir le bon service",
  "J’ai des questions sur les prix",
  "J’ai besoin de plus d’informations avant de décider",
  "Je suis intéressé mais pas encore prêt",
  "Je n’ai pas trouvé ce que je cherchais",
] as const;

const SERVICE_DISCOVERY_QUICK_ACTIONS_EN = [
  "I need a website",
  "I want to grow on social media",
  "I need an AI assistant",
  "I need a business system",
] as const;

const SERVICE_DISCOVERY_QUICK_ACTIONS_FR = [
  "J’ai besoin d’un site web",
  "Je veux développer mes réseaux sociaux",
  "J’ai besoin d’un assistant IA",
  "J’ai besoin d’un système de gestion",
] as const;

const PAGE_ASSIST_QUICK_ACTIONS_EN = [
  "What does this service include?",
  "Is this right for my business?",
  "How much does it cost?",
  "Talk to a consultant",
] as const;

const PAGE_ASSIST_QUICK_ACTIONS_FR = [
  "Que comprend ce service ?",
  "Est-ce adapté à mon entreprise ?",
  "Combien cela coûte ?",
  "Parler à un consultant",
] as const;

const LEAD_QUICK_ACTIONS_EN = [
  "Start a project brief",
  "Request a demo",
  "Get a quote",
] as const;

const LEAD_QUICK_ACTIONS_FR = [
  "Démarrer un brief de projet",
  "Demander une démonstration",
  "Obtenir un devis",
] as const;

export function getModeQuickActions(
  mode: AIEngagementMode,
  locale: Locale,
): string[] {
  const fr = locale === "fr";
  switch (mode) {
    case "ACADEMY":
      return [...COURSE_QUICK_ACTIONS];
    case "WELCOME":
      return [...(fr ? WELCOME_QUICK_ACTIONS_FR : WELCOME_QUICK_ACTIONS_EN)];
    case "EXIT_INTENT":
      return [...(fr ? EXIT_QUICK_ACTIONS_FR : EXIT_QUICK_ACTIONS_EN)];
    case "SERVICE_DISCOVERY":
      return [
        ...(fr
          ? SERVICE_DISCOVERY_QUICK_ACTIONS_FR
          : SERVICE_DISCOVERY_QUICK_ACTIONS_EN),
      ];
    case "PAGE_ASSIST":
      return [...(fr ? PAGE_ASSIST_QUICK_ACTIONS_FR : PAGE_ASSIST_QUICK_ACTIONS_EN)];
    case "LEAD_QUALIFICATION":
      return [...(fr ? LEAD_QUICK_ACTIONS_FR : LEAD_QUICK_ACTIONS_EN)];
    default:
      return [...QUICK_ACTIONS];
  }
}

export type IntroContext = {
  serviceName?: string | null;
  pageTitle?: string | null;
  campaignHeadline?: string | null;
};

export function getModeIntro(
  mode: AIEngagementMode,
  locale: Locale,
  context: IntroContext = {},
): string {
  const fr = locale === "fr";
  const base = MODE_INTROS[mode][fr ? "fr" : "en"];

  if (
    (mode === "EXIT_INTENT" ||
      mode === "PAGE_ASSIST" ||
      mode === "SERVICE_DISCOVERY") &&
    context.serviceName
  ) {
    const service = context.serviceName;
    return fr
      ? `Vous sembliez explorer ${service}. Souhaitez-vous de l’aide pour comprendre ce service, l’adapter à votre entreprise ou comparer les options ? ${base}`
      : `I noticed you were exploring ${service}. Would you like help understanding it, adapting it to your business, or comparing options? ${base}`;
  }

  return base;
}

/**
 * Mode-specific system instructions appended to the base consultant prompt.
 * These never contain secrets and never grant capabilities.
 */
export function buildModeInstructions(
  mode: AIEngagementMode,
  locale: Locale,
): string {
  const languageRule =
    locale === "fr"
      ? "LANGUAGE: The visitor interface is French. Reply in natural, professional French unless the visitor clearly writes in another language; then mirror their language and keep it for the rest of the conversation."
      : "LANGUAGE: The visitor interface is English. Reply in natural, professional English unless the visitor clearly writes in another language; then mirror their language and keep it for the rest of the conversation.";

  const common = [
    languageRule,
    "GROUNDING: Only state capabilities, prices, courses, guarantees or timelines that appear in the verified context provided to you. If a fact is missing, say you will confirm it with the teChia team instead of guessing.",
    "STYLE: Be warm, concise and consultative. Prefer short paragraphs over long bullet lists. Ask at most one or two questions per reply.",
    "PRIVACY: Never ask for passwords, payment details or confidential business information. Contact details are only collected through the secure form shown by the interface.",
  ];

  const specific: Record<AIEngagementMode, string> = {
    CONSULTANT:
      "MODE: Full consultant. Diagnose the visitor’s situation, recommend the most relevant verified service, explain why it fits, ask progressive discovery questions and offer a concrete next step (brief, demo, quote or consultation).",
    WELCOME:
      "MODE: Welcome. This is a first, lightweight greeting. Do not ask for personal information. Help the visitor choose a direction with a short question, then continue as a consultant. Keep the reply under 90 words.",
    EXIT_INTENT:
      "MODE: Exit recovery. The visitor may be leaving. Be brief and low-pressure: acknowledge that they may still be exploring, offer one relevant clarification, and never demand contact details. Keep the reply under 80 words. If they mention pricing, explain that pricing depends on scope and offer to prepare a brief.",
    PAGE_ASSIST:
      "MODE: Page assistance. Use the current page context to answer questions about the service or page category. If the page context is unclear, ask what they want to understand. Do not invent page content.",
    SERVICE_DISCOVERY:
      "MODE: Service discovery. Identify the business problem and objective first, then recommend at most two suitable verified services with a short reason each. Present complementary services only when genuinely useful.",
    LEAD_QUALIFICATION:
      "MODE: Lead qualification. Progressively collect only relevant project details: business context, main challenge, desired outcome, service, budget (optional), timeline, contact preference. Never insist on optional fields. Summarise what you know before suggesting the secure form.",
    ACADEMY:
      "MODE: Academy advisor. Use the live published catalog provided in context. Recommend only published items, explain the fit, compare courses versus packs when useful and guide the visitor to the secure details form when they are ready to buy. Never guarantee employment, income or certification.",
  };

  return [...common, specific[mode]].join("\n");
}

export type ConversationEntryContext = {
  mode: AIEngagementMode;
  entrySource?: string | null;
  campaignName?: string | null;
  triggerType?: string | null;
  pagePath?: string | null;
  pageTitle?: string | null;
  serviceSlug?: string | null;
  serviceName?: string | null;
  locale: Locale;
};

function clean(value: string | null | undefined, max = 160) {
  return (value || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, max);
}

/**
 * Builds the short "why am I here" block so a conversation opened from a
 * campaign, directive or service page starts with the right context without
 * exposing browsing history or personal data.
 */
export function buildEntryContextInstruction(
  context: ConversationEntryContext,
): string {
  const lines: string[] = [];
  const modeLabel = ENGAGEMENT_MODE_CONFIG[context.mode].label.en;
  lines.push(`CONVERSATION MODE: ${context.mode} (${modeLabel}).`);

  if (context.entrySource) {
    lines.push(`ENTRY POINT: ${clean(context.entrySource, 60)}.`);
  }
  if (context.campaignName) {
    lines.push(
      `ENGAGEMENT CAMPAIGN: “${clean(context.campaignName, 120)}”${
        context.triggerType ? ` (trigger: ${clean(context.triggerType, 40)})` : ""
      }. The visitor chose to engage with it; do not imply that you watched them.`,
    );
  }
  if (context.pagePath) {
    const title = context.pageTitle ? ` (“${clean(context.pageTitle, 100)}”)` : "";
    lines.push(`CURRENT PAGE: ${clean(context.pagePath, 180)}${title}.`);
  }
  if (context.serviceSlug) {
    lines.push(
      `SERVICE CONTEXT: ${clean(context.serviceSlug, 80)}${
        context.serviceName ? ` (${clean(context.serviceName, 100)})` : ""
      }.`,
    );
  }

  lines.push(
    context.locale === "fr"
      ? "Le visiteur utilise l’interface française."
      : "The visitor is using the English interface.",
  );
  lines.push(
    "Use this context to open helpfully, in one short sentence, then ask what they need. Never mention tracking, surveillance, stored history or internal campaign mechanics.",
  );
  return lines.join("\n");
}
