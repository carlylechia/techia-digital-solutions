import { describe, expect, it } from "vitest";
import {
  buildContextualOpening,
  detectDevice,
  isCheckoutRoute,
  isFeatureEnabledForInteraction,
  isFrequencyBlocked,
  isInternalRoute,
  isSafeNavigationHref,
  isTriggerSatisfied,
  matchesPathRules,
  matchesTargeting,
  pathMatchesPattern,
  resolveCampaignSelection,
  resolveLocalizedCopy,
  safeNavigationHref,
  shouldSuppressEngagement,
  type RuleCampaign,
} from "@/lib/engagement/rules";
import { DEFAULT_ENGAGEMENT_SETTINGS } from "@/lib/engagement/types";

function campaign(overrides: Partial<RuleCampaign> = {}): RuleCampaign {
  return {
    id: "campaign-1",
    interactionType: "WELCOME",
    triggerType: "DELAY",
    pageIncludePatterns: [],
    pageExcludePatterns: [],
    deviceTargeting: [],
    localeTargeting: [],
    visitorTargeting: "ALL",
    delaySeconds: 5,
    scrollThreshold: 0,
    minPagesViewed: 0,
    timeOnPageSeconds: 0,
    frequencyDays: 7,
    maxPerSession: 1,
    startAt: null,
    endAt: null,
    priority: 50,
    status: "ACTIVE",
    ...overrides,
  };
}

const triggerContext = {
  now: new Date("2026-12-23T12:00:00Z"),
  elapsedSeconds: 10,
  scrollPercent: 50,
  pagesViewed: 3,
  isReturning: false,
  exitIntent: false,
};

const targetingContext = {
  path: "/services/seo",
  locale: "en",
  device: "desktop" as const,
  isReturning: false,
  now: new Date("2026-12-23T12:00:00Z"),
};

const selectionBase = {
  ...triggerContext,
  ...targetingContext,
  featureEnabled: () => true,
  frequencyState: () => ({ shownThisSession: 0 }),
};

describe("engagement targeting rules", () => {
  it("matches exact, prefix and glob path patterns", () => {
    expect(pathMatchesPattern("/services/seo", "/services/seo")).toBe(true);
    expect(pathMatchesPattern("/services/seo/audit", "/services/seo")).toBe(true);
    expect(pathMatchesPattern("/services/seo", "/services")).toBe(true);
    expect(pathMatchesPattern("/services/seo", "/services/*")).toBe(true);
    expect(pathMatchesPattern("/about", "/services")).toBe(false);
    expect(pathMatchesPattern("/courses/checkout?x=1", "/courses/checkout")).toBe(true);
    expect(pathMatchesPattern("/", "/")).toBe(true);
    expect(
      pathMatchesPattern("/services/seo", "https://techiadigital.com/services/seo"),
    ).toBe(true);
  });

  it("only allows safe CTA navigation targets", () => {
    expect(isSafeNavigationHref("/contact")).toBe(true);
    expect(isSafeNavigationHref("https://techiadigital.com/services")).toBe(true);
    expect(isSafeNavigationHref("//evil.example.com")).toBe(false);
    expect(isSafeNavigationHref("javascript:alert(1)")).toBe(false);
    expect(isSafeNavigationHref("data:text/html,hello")).toBe(false);
    expect(isSafeNavigationHref(" //evil.example.com")).toBe(false);
    expect(isSafeNavigationHref(" /contact")).toBe(true);
    expect(safeNavigationHref(" /contact")).toBe("/contact");
    expect(safeNavigationHref("/contact")).toBe("/contact");
  });

  it("lets exclusions win over inclusions", () => {
    expect(matchesPathRules("/services/seo", ["/services"], [])).toBe(true);
    expect(matchesPathRules("/services/seo", ["/services"], ["/services/seo"])).toBe(false);
    expect(matchesPathRules("/about", [], [])).toBe(true);
  });

  it("detects device classes", () => {
    expect(detectDevice({ width: 390 })).toBe("mobile");
    expect(detectDevice({ width: 820 })).toBe("tablet");
    expect(detectDevice({ width: 1440 })).toBe("desktop");
    expect(detectDevice({ width: 0, userAgent: "iPhone Mobile" })).toBe("mobile");
  });

  it("respects date windows, locale, device and audience targeting", () => {
    expect(matchesTargeting(campaign(), targetingContext)).toBe(true);
    expect(
      matchesTargeting(campaign({ deviceTargeting: ["mobile"] }), targetingContext),
    ).toBe(false);
    expect(
      matchesTargeting(campaign({ localeTargeting: ["fr"] }), targetingContext),
    ).toBe(false);
    expect(
      matchesTargeting(campaign({ visitorTargeting: "RETURNING" }), targetingContext),
    ).toBe(false);
    expect(
      matchesTargeting(campaign({ visitorTargeting: "NEW" }), {
        ...targetingContext,
        isReturning: true,
      }),
    ).toBe(false);
    expect(
      matchesTargeting(
        campaign({ startAt: "2027-01-01T00:00:00Z" }),
        targetingContext,
      ),
    ).toBe(false);
    expect(
      matchesTargeting(
        campaign({ endAt: "2026-01-01T00:00:00Z" }),
        targetingContext,
      ),
    ).toBe(false);
  });

  it("evaluates each deterministic trigger", () => {
    expect(isTriggerSatisfied(campaign({ triggerType: "DELAY", delaySeconds: 5 }), triggerContext)).toBe(true);
    expect(isTriggerSatisfied(campaign({ triggerType: "DELAY", delaySeconds: 30 }), triggerContext)).toBe(false);
    expect(isTriggerSatisfied(campaign({ triggerType: "SCROLL", scrollThreshold: 40 }), triggerContext)).toBe(true);
    expect(isTriggerSatisfied(campaign({ triggerType: "SCROLL", scrollThreshold: 90 }), triggerContext)).toBe(false);
    expect(isTriggerSatisfied(campaign({ triggerType: "PAGE_VIEW" }), triggerContext)).toBe(true);
    expect(isTriggerSatisfied(campaign({ triggerType: "PAGES_VIEWED", minPagesViewed: 3 }), triggerContext)).toBe(true);
    expect(isTriggerSatisfied(campaign({ triggerType: "TIME_ON_PAGE", timeOnPageSeconds: 10 }), triggerContext)).toBe(true);
    expect(isTriggerSatisfied(campaign({ triggerType: "RETURNING_VISITOR" }), triggerContext)).toBe(false);
    expect(isTriggerSatisfied(campaign({ triggerType: "EXIT_INTENT" }), { ...triggerContext, exitIntent: false })).toBe(false);
    expect(isTriggerSatisfied(campaign({ triggerType: "EXIT_INTENT" }), { ...triggerContext, exitIntent: true })).toBe(true);
    expect(
      isTriggerSatisfied(
        campaign({ triggerType: "EXIT_INTENT", timeOnPageSeconds: 60 }),
        { ...triggerContext, exitIntent: true },
      ),
    ).toBe(false);
  });

  it("enforces frequency caps and per-session limits", () => {
    const now = new Date("2026-12-23T12:00:00Z");
    expect(isFrequencyBlocked({ frequencyDays: 7, maxPerSession: 1 }, { shownThisSession: 0 }, now)).toBe(false);
    expect(isFrequencyBlocked({ frequencyDays: 7, maxPerSession: 1 }, { shownThisSession: 1 }, now)).toBe(true);
    expect(
      isFrequencyBlocked(
        { frequencyDays: 7, maxPerSession: 1 },
        { shownThisSession: 0, lastShownAt: now.getTime() - 2 * 24 * 60 * 60 * 1000 },
        now,
      ),
    ).toBe(true);
    expect(
      isFrequencyBlocked(
        { frequencyDays: 7, maxPerSession: 1 },
        { shownThisSession: 0, lastShownAt: now.getTime() - 10 * 24 * 60 * 60 * 1000 },
        now,
      ),
    ).toBe(false);
  });

  it("resolves only one intrusive surface, by priority", () => {
    const selection = resolveCampaignSelection(
      [
        campaign({ id: "a", priority: 10 }),
        campaign({ id: "b", priority: 90, interactionType: "EXIT_INTENT", triggerType: "PAGE_VIEW" }),
        campaign({ id: "c", priority: 50, interactionType: "ACTIVE_DIRECTIVE", triggerType: "PAGE_VIEW" }),
      ],
      selectionBase,
    );
    expect(selection.intrusive?.id).toBe("b");
    expect(selection.directive).toBeNull();
  });

  it("shows a directive only when no intrusive surface is eligible", () => {
    const directive = campaign({
      id: "directive",
      interactionType: "ACTIVE_DIRECTIVE",
      triggerType: "PAGE_VIEW",
    });
    const selection = resolveCampaignSelection([directive], selectionBase);
    expect(selection.intrusive).toBeNull();
    expect(selection.directive?.id).toBe("directive");
  });

  it("respects disabled features, frequency and suppression", () => {
    const base = campaign({ triggerType: "PAGE_VIEW" });
    expect(
      resolveCampaignSelection([base], {
        ...selectionBase,
        featureEnabled: () => false,
      }).intrusive,
    ).toBeNull();
    expect(
      resolveCampaignSelection([base], {
        ...selectionBase,
        frequencyState: () => ({ shownThisSession: 1 }),
      }).intrusive,
    ).toBeNull();
    expect(
      resolveCampaignSelection([base], { ...selectionBase, suppressed: true }).intrusive,
    ).toBeNull();
  });

  it("maps feature flags independently per surface", () => {
    expect(isFeatureEnabledForInteraction(DEFAULT_ENGAGEMENT_SETTINGS, "WELCOME")).toBe(true);
    expect(isFeatureEnabledForInteraction(DEFAULT_ENGAGEMENT_SETTINGS, "ACTIVE_DIRECTIVE")).toBe(true);
    const disabled = { ...DEFAULT_ENGAGEMENT_SETTINGS, exitIntentEnabled: false };
    expect(isFeatureEnabledForInteraction(disabled, "EXIT_INTENT")).toBe(false);
    expect(isFeatureEnabledForInteraction(disabled, "WELCOME")).toBe(true);
  });

  it("suppresses prompts for chat, forms, checkout and internal routes", () => {
    expect(
      shouldSuppressEngagement({
        chatOpen: true,
        formActive: false,
        checkoutRoute: false,
        internalRoute: false,
      }),
    ).toBe(true);
    expect(
      shouldSuppressEngagement({
        chatOpen: false,
        formActive: false,
        checkoutRoute: false,
        internalRoute: false,
      }),
    ).toBe(false);
    expect(isCheckoutRoute("/courses/checkout")).toBe(true);
    expect(isCheckoutRoute("/services/seo")).toBe(false);
    expect(isInternalRoute("/admin/engagement")).toBe(true);
    expect(isInternalRoute("/writer")).toBe(true);
    expect(isInternalRoute("/services")).toBe(false);
  });

  it("falls back to English copy and writes bilingual openings", () => {
    expect(resolveLocalizedCopy({ en: "Hello" }, "fr")).toBe("Hello");
    expect(resolveLocalizedCopy({ en: "Hello", fr: "Bonjour" }, "fr")).toBe("Bonjour");
    expect(buildContextualOpening({ locale: "en" })).toMatch(/Need help/i);
    expect(buildContextualOpening({ locale: "fr" })).toMatch(/Besoin d’aide/i);
    expect(
      buildContextualOpening({
        locale: "fr",
        serviceName: "SEO",
        interactionType: "EXIT_INTENT",
      }),
    ).toMatch(/SEO/);
  });
});
