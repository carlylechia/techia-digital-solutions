import {
  DEFAULT_ENGAGEMENT_SETTINGS,
  type EngagementDevice,
  type EngagementInteractionType,
  type EngagementSettingsSnapshot,
  type EngagementVisitorTargeting,
  type LocalizedCopy,
} from "./types";

/**
 * Pure, deterministic engagement rules.
 *
 * No AI call and no database access happens here, so the exact same functions
 * can gate a popup in the browser and validate eligibility on the server. All
 * decisions are reproducible for a given input.
 */

export type RuleCampaign = {
  id: string;
  interactionType: EngagementInteractionType;
  triggerType: string;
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
  startAt?: Date | string | null;
  endAt?: Date | string | null;
  priority: number;
  status?: string;
};

export type TriggerContext = {
  now: Date;
  elapsedSeconds: number;
  scrollPercent: number;
  pagesViewed: number;
  isReturning: boolean;
  exitIntent: boolean;
};

export type TargetingContext = {
  path: string;
  locale: string;
  device: EngagementDevice;
  isReturning: boolean;
  now: Date;
};

export function detectDevice(input: {
  width: number;
  userAgent?: string;
}): EngagementDevice {
  if (input.width > 0 && input.width < 768) return "mobile";
  if (input.width >= 768 && input.width < 1100) return "tablet";
  if (input.width > 0) return "desktop";
  // Fallback when no viewport is available (SSR/tests): use the user agent.
  const ua = (input.userAgent || "").toLowerCase();
  if (/mobile|iphone|android.*mobile/.test(ua)) return "mobile";
  if (/ipad|tablet/.test(ua)) return "tablet";
  return "desktop";
}

function globToRegExp(pattern: string): RegExp {
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*");
  return new RegExp(`^${escaped}$`, "i");
}

/**
 * Path matching supports globs (`/services/*`) and plain prefixes
 * (`/services` also matches `/services/seo`). Query strings are ignored.
 */
export function pathMatchesPattern(path: string, pattern: string): boolean {
  const cleanPath = (path || "/").split(/[?#]/)[0] || "/";
  let cleanPattern = (pattern || "").trim().split(/[?#]/)[0];
  if (!cleanPattern) return false;
  // Absolute URLs are accepted in the editor; matching always uses the path.
  if (/^https?:\/\//i.test(cleanPattern)) {
    try {
      cleanPattern = new URL(cleanPattern).pathname || "/";
    } catch {
      return false;
    }
  }
  if (cleanPattern.includes("*")) {
    return globToRegExp(cleanPattern).test(cleanPath);
  }
  if (cleanPattern === "/") return cleanPath === "/";
  return (
    cleanPath === cleanPattern ||
    cleanPath.startsWith(`${cleanPattern.replace(/\/$/, "")}/`)
  );
}

export function matchesPathRules(
  path: string,
  includePatterns: string[],
  excludePatterns: string[],
): boolean {
  if (excludePatterns.some((pattern) => pathMatchesPattern(path, pattern))) {
    return false;
  }
  if (includePatterns.length === 0) return true;
  return includePatterns.some((pattern) => pathMatchesPattern(path, pattern));
}

export function resolveLocalizedCopy(
  copy: LocalizedCopy | null | undefined,
  locale: string,
): string {
  if (!copy) return "";
  if (locale === "fr") return copy.fr?.trim() || copy.en;
  return copy.en;
}

export function isFeatureEnabledForInteraction(
  settings: EngagementSettingsSnapshot | null | undefined,
  interactionType: EngagementInteractionType,
): boolean {
  const resolved = settings ?? DEFAULT_ENGAGEMENT_SETTINGS;
  switch (interactionType) {
    case "WELCOME":
      return resolved.welcomeEnabled;
    case "EXIT_INTENT":
      return resolved.exitIntentEnabled;
    case "CONTEXTUAL_PROMPT":
      return resolved.contextualPromptsEnabled;
    case "ACTIVE_DIRECTIVE":
      return resolved.activeDirectivesEnabled;
    default:
      return false;
  }
}

export function isCampaignInDateWindow(
  campaign: Pick<RuleCampaign, "startAt" | "endAt">,
  now: Date,
): boolean {
  const time = now.getTime();
  if (campaign.startAt) {
    const start = new Date(campaign.startAt).getTime();
    if (Number.isFinite(start) && time < start) return false;
  }
  if (campaign.endAt) {
    const end = new Date(campaign.endAt).getTime();
    if (Number.isFinite(end) && time > end) return false;
  }
  return true;
}

export function matchesTargeting(
  campaign: RuleCampaign,
  context: TargetingContext,
): boolean {
  if (!isCampaignInDateWindow(campaign, context.now)) return false;
  if (
    campaign.deviceTargeting.length > 0 &&
    !campaign.deviceTargeting.includes(context.device)
  ) {
    return false;
  }
  if (
    campaign.localeTargeting.length > 0 &&
    !campaign.localeTargeting.includes(context.locale)
  ) {
    return false;
  }
  if (campaign.visitorTargeting === "NEW" && context.isReturning) return false;
  if (campaign.visitorTargeting === "RETURNING" && !context.isReturning) {
    return false;
  }
  return matchesPathRules(
    context.path,
    campaign.pageIncludePatterns,
    campaign.pageExcludePatterns,
  );
}

export function isTriggerSatisfied(
  campaign: Pick<
    RuleCampaign,
    | "triggerType"
    | "delaySeconds"
    | "scrollThreshold"
    | "minPagesViewed"
    | "timeOnPageSeconds"
  >,
  context: TriggerContext,
): boolean {
  switch (campaign.triggerType) {
    case "DELAY":
      return context.elapsedSeconds >= campaign.delaySeconds;
    case "SCROLL":
      return context.scrollPercent >= Math.max(1, campaign.scrollThreshold);
    case "EXIT_INTENT":
      return (
        context.exitIntent &&
        context.elapsedSeconds >=
          Math.max(campaign.delaySeconds, campaign.timeOnPageSeconds)
      );
    case "PAGE_VIEW":
      return true;
    case "PAGES_VIEWED":
      return context.pagesViewed >= Math.max(1, campaign.minPagesViewed);
    case "TIME_ON_PAGE":
      return context.elapsedSeconds >= Math.max(1, campaign.timeOnPageSeconds);
    case "RETURNING_VISITOR":
      return context.isReturning;
    default:
      return false;
  }
}

export type FrequencyState = {
  lastShownAt?: number | null;
  shownThisSession: number;
};

export type FrequencyCheck = {
  frequencyDays: number;
  maxPerSession: number;
};

export function isFrequencyBlocked(
  campaign: FrequencyCheck,
  state: FrequencyState,
  now: Date,
): boolean {
  if (campaign.maxPerSession > 0 && state.shownThisSession >= campaign.maxPerSession) {
    return true;
  }
  if (campaign.frequencyDays > 0 && state.lastShownAt) {
    const elapsedMs = now.getTime() - state.lastShownAt;
    if (elapsedMs < campaign.frequencyDays * 24 * 60 * 60 * 1000) return true;
  }
  return false;
}

export type SelectionContext = TriggerContext &
  TargetingContext & {
    settings?: EngagementSettingsSnapshot | null;
    featureEnabled: (campaign: RuleCampaign) => boolean;
    frequencyState: (campaign: RuleCampaign) => FrequencyState;
    suppressed?: boolean;
  };

export type CampaignSelection = {
  intrusive: RuleCampaign | null;
  directive: RuleCampaign | null;
};

function sortCampaigns(a: RuleCampaign, b: RuleCampaign) {
  if (b.priority !== a.priority) return b.priority - a.priority;
  return a.id.localeCompare(b.id);
}

/**
 * Resolves at most one intrusive surface and, when there is no intrusive
 * surface, at most one active directive. Priority first, then stable id order.
 */
export function resolveCampaignSelection(
  campaigns: RuleCampaign[],
  context: SelectionContext,
): CampaignSelection {
  if (context.suppressed) return { intrusive: null, directive: null };

  const eligible = campaigns
    .filter((campaign) => campaign.status === undefined || campaign.status === "ACTIVE")
    .filter((campaign) => context.featureEnabled(campaign))
    .filter((campaign) => matchesTargeting(campaign, context))
    .filter((campaign) => isTriggerSatisfied(campaign, context))
    .filter(
      (campaign) =>
        !isFrequencyBlocked(campaign, context.frequencyState(campaign), context.now),
    )
    .sort(sortCampaigns);

  const intrusive =
    eligible.find((campaign) => campaign.interactionType !== "ACTIVE_DIRECTIVE") ??
    null;
  if (intrusive) return { intrusive, directive: null };

  const directive =
    eligible.find((campaign) => campaign.interactionType === "ACTIVE_DIRECTIVE") ??
    null;
  return { intrusive: null, directive };
}

export type SuppressionContext = {
  chatOpen: boolean;
  formActive: boolean;
  checkoutRoute: boolean;
  internalRoute: boolean;
  otherSurfaceOpen?: boolean;
};

export function shouldSuppressEngagement(context: SuppressionContext): boolean {
  return Boolean(
    context.chatOpen ||
      context.formActive ||
      context.checkoutRoute ||
      context.internalRoute ||
      context.otherSurfaceOpen,
  );
}

const INTERNAL_ROUTE_PATTERNS = [
  "/admin",
  "/writer",
  "/client-portal",
  "/api",
];

const CHECKOUT_ROUTE_PATTERNS = [
  "/checkout",
  "/courses/checkout",
  "/payment",
  "/paiement",
];

export function isInternalRoute(path: string): boolean {
  return INTERNAL_ROUTE_PATTERNS.some((pattern) =>
    pathMatchesPattern(path, pattern),
  );
}

/**
 * Only relative paths and http(s) URLs may ever be navigated to from campaign
 * content. Blocks `javascript:`, `data:`, protocol-relative and malformed URLs.
 */
export function isSafeNavigationHref(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 300) return false;
  if (/[\u0000-\u001f\u007f\s]/.test(trimmed)) return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  return /^https?:\/\//i.test(trimmed);
}

export function safeNavigationHref(
  value: string | null | undefined,
): string | null {
  return isSafeNavigationHref(value) ? value!.trim() : null;
}

export function isCheckoutRoute(path: string): boolean {
  return CHECKOUT_ROUTE_PATTERNS.some((pattern) =>
    pathMatchesPattern(path, pattern),
  );
}

export function buildContextualOpening(input: {
  locale: string;
  serviceName?: string | null;
  interactionType?: EngagementInteractionType;
}): string {
  const { locale, serviceName, interactionType } = input;
  const fr = locale === "fr";

  if (serviceName) {
    if (interactionType === "EXIT_INTENT") {
      return fr
        ? `Avant de partir : avez-vous une question sur ${serviceName} ? Je peux préciser ce que nous faisons ou ce qu’il vous faudrait.`
        : `Before you go: any question about ${serviceName}? I can clarify what we do or what you might need.`;
    }
    return fr
      ? `Vous consultez ${serviceName}. Souhaitez-vous de l’aide pour savoir si c’est adapté à votre entreprise ?`
      : `You’re looking at ${serviceName}. Would you like help deciding whether it fits your business?`;
  }

  return fr
    ? "Besoin d’aide pour choisir la bonne solution digitale ? Je peux vous aider à clarifier la prochaine étape."
    : "Need help choosing the right digital solution? I can help you clarify the next step.";
}
