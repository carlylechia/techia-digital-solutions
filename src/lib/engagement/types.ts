/**
 * Shared types for the website smart engagement engine.
 *
 * Campaigns are stored with string enums and JSON targeting so the feature
 * stays additive and migration-safe. These constants are the single source of
 * truth shared by the admin editor, the public API and the coordinator.
 */

export const ENGAGEMENT_INTERACTION_TYPES = [
  "WELCOME",
  "EXIT_INTENT",
  "CONTEXTUAL_PROMPT",
  "ACTIVE_DIRECTIVE",
] as const;
export type EngagementInteractionType =
  (typeof ENGAGEMENT_INTERACTION_TYPES)[number];

export const ENGAGEMENT_TRIGGER_TYPES = [
  "DELAY",
  "SCROLL",
  "EXIT_INTENT",
  "PAGE_VIEW",
  "PAGES_VIEWED",
  "TIME_ON_PAGE",
  "RETURNING_VISITOR",
] as const;
export type EngagementTriggerType = (typeof ENGAGEMENT_TRIGGER_TYPES)[number];

export const ENGAGEMENT_CTA_ACTIONS = [
  "NONE",
  "OPEN_CHAT",
  "OPEN_CONSULTANT",
  "NAVIGATE",
  "START_QUESTION_FLOW",
] as const;
export type EngagementCtaAction = (typeof ENGAGEMENT_CTA_ACTIONS)[number];

export const ENGAGEMENT_CAMPAIGN_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "PAUSED",
  "ARCHIVED",
] as const;
export type EngagementCampaignStatus =
  (typeof ENGAGEMENT_CAMPAIGN_STATUSES)[number];

export const ENGAGEMENT_VISITOR_TARGETING = ["ALL", "NEW", "RETURNING"] as const;
export type EngagementVisitorTargeting =
  (typeof ENGAGEMENT_VISITOR_TARGETING)[number];

export const ENGAGEMENT_DEVICE_TARGETS = ["desktop", "tablet", "mobile"] as const;
export type EngagementDevice = (typeof ENGAGEMENT_DEVICE_TARGETS)[number];

export const ENGAGEMENT_LOCALES = ["en", "fr"] as const;

export const ENGAGEMENT_EVENT_TYPES = [
  "IMPRESSION",
  "DISMISSAL",
  "CHAT_OPENED",
  "CTA_CLICKED",
  "QUESTION_ANSWERED",
  "RESPONSE_COMPLETED",
  "LEAD_FORM_OPENED",
  "LEAD_SUBMITTED",
  "CONVERSION_ATTRIBUTED",
] as const;
export type EngagementEventType = (typeof ENGAGEMENT_EVENT_TYPES)[number];

export const ENGAGEMENT_ANSWER_TYPES = [
  "SINGLE_CHOICE",
  "MULTI_CHOICE",
  "SHORT_TEXT",
] as const;
export type EngagementAnswerType = (typeof ENGAGEMENT_ANSWER_TYPES)[number];

export type LocalizedCopy = { en: string; fr?: string };

export type EngagementQuestionOption = {
  id: string;
  label: LocalizedCopy;
};

export type EngagementQuestionStep = {
  id: string;
  question: LocalizedCopy;
  description?: LocalizedCopy;
  answerType: EngagementAnswerType;
  options?: EngagementQuestionOption[];
  required?: boolean;
  allowFreeText?: boolean;
  nextStepId?: string | null;
  cta?: {
    label: LocalizedCopy;
    action: EngagementCtaAction;
    href?: string;
  } | null;
};

export type EngagementQuestionFlow = {
  version: 1;
  startStepId?: string;
  steps: EngagementQuestionStep[];
};

export type EngagementTriggerConfig = {
  /** Exit intent needs no extra config; delay is read from delaySeconds. */
  scrollPercent?: number;
  pagesViewed?: number;
  timeOnPageSeconds?: number;
};

export type EngagementCampaignTargeting = {
  pageIncludePatterns: string[];
  pageExcludePatterns: string[];
  deviceTargeting: EngagementDevice[];
  localeTargeting: string[];
  visitorTargeting: EngagementVisitorTargeting;
};

export type EngagementCampaignConfig = {
  name: string;
  interactionType: EngagementInteractionType;
  headline: LocalizedCopy;
  description?: LocalizedCopy;
  triggerType: EngagementTriggerType;
  triggerConfig?: EngagementTriggerConfig;
  pageIncludePatterns: string[];
  pageExcludePatterns: string[];
  deviceTargeting: EngagementDevice[];
  localeTargeting: string[];
  visitorTargeting: EngagementVisitorTargeting;
  delaySeconds: number;
  scrollThreshold: number;
  minPagesViewed: number;
  timeOnPageSeconds: number;
  frequencyDays: number;
  maxPerSession: number;
  startAt?: string | null;
  endAt?: string | null;
  priority: number;
  status: EngagementCampaignStatus;
  ctaLabel?: LocalizedCopy;
  ctaAction: EngagementCtaAction;
  ctaHref?: string | null;
  chatMode?: string | null;
  questionFlow?: EngagementQuestionFlow | null;
};

export type EngagementSettingsSnapshot = {
  growthAgentEnabled: boolean;
  welcomeEnabled: boolean;
  exitIntentEnabled: boolean;
  contextualPromptsEnabled: boolean;
  activeDirectivesEnabled: boolean;
};

export const DEFAULT_ENGAGEMENT_SETTINGS: EngagementSettingsSnapshot = {
  growthAgentEnabled: true,
  welcomeEnabled: true,
  exitIntentEnabled: true,
  contextualPromptsEnabled: true,
  activeDirectivesEnabled: true,
};

/** Public campaign payload. Internal names, notes and admin ids are never sent. */
export type PublicEngagementCampaign = {
  id: string;
  interactionType: EngagementInteractionType;
  triggerType: EngagementTriggerType;
  headline: string;
  description: string | null;
  ctaLabel: string | null;
  ctaAction: EngagementCtaAction;
  ctaHref: string | null;
  chatMode: string | null;
  questionFlow: EngagementQuestionFlow | null;
  delaySeconds: number;
  scrollThreshold: number;
  minPagesViewed: number;
  timeOnPageSeconds: number;
  frequencyDays: number;
  priority: number;
  maxPerSession: number;
};

export type PublicEngagementConfig = {
  settings: EngagementSettingsSnapshot;
  campaigns: PublicEngagementCampaign[];
  visitor: {
    visitorKey: string | null;
    sessionId: string | null;
    isReturning: boolean;
    device: EngagementDevice;
    locale: string;
  };
};

export function isInteractionType(
  value: unknown,
): value is EngagementInteractionType {
  return (
    typeof value === "string" &&
    (ENGAGEMENT_INTERACTION_TYPES as readonly string[]).includes(value)
  );
}

export function isTriggerType(value: unknown): value is EngagementTriggerType {
  return (
    typeof value === "string" &&
    (ENGAGEMENT_TRIGGER_TYPES as readonly string[]).includes(value)
  );
}

export function isCtaAction(value: unknown): value is EngagementCtaAction {
  return (
    typeof value === "string" &&
    (ENGAGEMENT_CTA_ACTIONS as readonly string[]).includes(value)
  );
}

export function isCampaignStatus(
  value: unknown,
): value is EngagementCampaignStatus {
  return (
    typeof value === "string" &&
    (ENGAGEMENT_CAMPAIGN_STATUSES as readonly string[]).includes(value)
  );
}
