import { describe, expect, it } from "vitest";
import {
  AI_ENGAGEMENT_MODES,
  ENGAGEMENT_MODE_CONFIG,
  buildEntryContextInstruction,
  buildModeInstructions,
  getModeIntro,
  getModeQuickActions,
  normalizeEngagementMode,
} from "@/lib/ai/modes";
import { QUICK_ACTIONS } from "@/lib/ai/prompts";

describe("AI engagement modes", () => {
  it("accepts every declared mode and is case-insensitive", () => {
    for (const mode of AI_ENGAGEMENT_MODES) {
      expect(normalizeEngagementMode(mode.toLowerCase())).toBe(mode);
    }
  });

  it("falls back to CONSULTANT for unknown or unsafe values", () => {
    expect(normalizeEngagementMode("ADMIN")).toBe("CONSULTANT");
    expect(normalizeEngagementMode(null)).toBe("CONSULTANT");
    expect(normalizeEngagementMode({ mode: "ACADEMY" })).toBe("CONSULTANT");
  });

  it("keeps the consultant quick actions backwards compatible", () => {
    expect(getModeQuickActions("CONSULTANT", "en")).toEqual([...QUICK_ACTIONS]);
  });

  it("localises welcome and exit quick actions", () => {
    const welcomeEn = getModeQuickActions("WELCOME", "en");
    const welcomeFr = getModeQuickActions("WELCOME", "fr");
    const exitFr = getModeQuickActions("EXIT_INTENT", "fr");
    expect(welcomeEn.length).toBeGreaterThan(3);
    expect(welcomeFr.length).toBe(welcomeEn.length);
    expect(welcomeFr).not.toEqual(welcomeEn);
    expect(exitFr[0]).toMatch(/explore/i);
  });

  it("produces a bilingual intro and contextual service intro", () => {
    expect(getModeIntro("WELCOME", "en")).toMatch(/Welcome to teChia/i);
    expect(getModeIntro("WELCOME", "fr")).toMatch(/Bienvenue/i);
    const contextual = getModeIntro("PAGE_ASSIST", "en", {
      serviceName: "Social Media Management",
    });
    expect(contextual).toMatch(/Social Media Management/);
    expect(contextual).toMatch(/I noticed you were exploring/i);
  });

  it("includes language, grounding and mode-specific instructions", () => {
    const fr = buildModeInstructions("ACADEMY", "fr");
    expect(fr).toMatch(/French/i);
    expect(fr).toMatch(/MODE: Academy advisor/i);
    expect(fr).toMatch(/never guarantee employment/i);
    const exit = buildModeInstructions("EXIT_INTENT", "en");
    expect(exit).toMatch(/Exit recovery/i);
    expect(exit).toMatch(/under 80 words/i);
  });

  it("keeps a smaller output budget for short-lived modes", () => {
    expect(ENGAGEMENT_MODE_CONFIG.EXIT_INTENT.maxOutputTokens).toBeLessThan(
      ENGAGEMENT_MODE_CONFIG.CONSULTANT.maxOutputTokens,
    );
    expect(ENGAGEMENT_MODE_CONFIG.WELCOME.maxHistory).toBeLessThan(
      ENGAGEMENT_MODE_CONFIG.CONSULTANT.maxHistory,
    );
  });

  it("builds a sanitised entry-context instruction without internal ids", () => {
    const instruction = buildEntryContextInstruction({
      mode: "EXIT_INTENT",
      entrySource: "ENGAGEMENT_CAMPAIGN",
      campaignName: "Pricing\nexit",
      triggerType: "EXIT_INTENT",
      pagePath: "/services/seo",
      pageTitle: "SEO services",
      serviceSlug: "seo",
      serviceName: "SEO Optimization",
      locale: "en",
    });
    expect(instruction).toContain("CONVERSATION MODE: EXIT_INTENT");
    expect(instruction).toContain("Pricing exit");
    expect(instruction).not.toContain("Pricing\nexit");
    expect(instruction).toContain("/services/seo");
    expect(instruction).toMatch(/never mention tracking/i);
  });
});
