import { describe, expect, it } from "vitest";
import { CAMPAIGN_TEMPLATES } from "@/lib/engagement/default-campaigns";
import {
  engagementCampaignInputSchema,
  engagementEventBatchSchema,
  engagementResponseSchema,
} from "@/lib/engagement/validation";

const baseCampaign = {
  name: "Test campaign",
  interactionType: "WELCOME" as const,
  headline: { en: "Hello there" },
  triggerType: "DELAY" as const,
};

describe("engagement payload validation", () => {
  it("accepts every starter template", () => {
    for (const template of CAMPAIGN_TEMPLATES) {
      const parsed = engagementCampaignInputSchema.safeParse(template.config);
      expect(parsed.success, template.id).toBe(true);
    }
  });

  it("applies safe defaults: drafts, no targeting, capped frequency", () => {
    const parsed = engagementCampaignInputSchema.parse(baseCampaign);
    expect(parsed.status).toBe("DRAFT");
    expect(parsed.delaySeconds).toBe(5);
    expect(parsed.priority).toBe(50);
    expect(parsed.frequencyDays).toBe(7);
    expect(parsed.maxPerSession).toBe(1);
    expect(parsed.visitorTargeting).toBe("ALL");
    expect(parsed.pageIncludePatterns).toEqual([]);
    expect(parsed.deviceTargeting).toEqual([]);
  });

  it("rejects malformed paths and unsafe free text sizes", () => {
    expect(
      engagementCampaignInputSchema.safeParse({
        ...baseCampaign,
        pageIncludePatterns: ["services"],
      }).success,
    ).toBe(false);
    expect(
      engagementCampaignInputSchema.safeParse({
        ...baseCampaign,
        headline: { en: "x".repeat(401) },
      }).success,
    ).toBe(false);
    expect(
      engagementCampaignInputSchema.safeParse({
        ...baseCampaign,
        name: "x",
      }).success,
    ).toBe(false);
  });

  it("requires a destination for NAVIGATE and a flow for START_QUESTION_FLOW", () => {
    expect(
      engagementCampaignInputSchema.safeParse({
        ...baseCampaign,
        ctaAction: "NAVIGATE",
      }).success,
    ).toBe(false);
    expect(
      engagementCampaignInputSchema.safeParse({
        ...baseCampaign,
        ctaAction: "NAVIGATE",
        ctaHref: "/contact",
      }).success,
    ).toBe(true);
    expect(
      engagementCampaignInputSchema.safeParse({
        ...baseCampaign,
        ctaAction: "START_QUESTION_FLOW",
      }).success,
    ).toBe(false);
  });

  it("rejects an end date before the start date", () => {
    const parsed = engagementCampaignInputSchema.safeParse({
      ...baseCampaign,
      startAt: "2027-01-10T00:00:00Z",
      endAt: "2027-01-01T00:00:00Z",
    });
    expect(parsed.success).toBe(false);
  });

  it("validates question flows: unique ids, options and next steps", () => {
    const flow = (overrides: Record<string, unknown>) => ({
      version: 1,
      steps: [
        {
          id: "first",
          question: { en: "Pick one" },
          answerType: "SINGLE_CHOICE",
          options: [
            { id: "a", label: { en: "A" } },
            { id: "b", label: { en: "B" } },
          ],
          ...overrides,
        },
      ],
    });

    expect(
      engagementCampaignInputSchema.safeParse({
        ...baseCampaign,
        questionFlow: flow({}),
      }).success,
    ).toBe(true);

    expect(
      engagementCampaignInputSchema.safeParse({
        ...baseCampaign,
        questionFlow: {
          version: 1,
          steps: [
            flow({}).steps[0],
            { ...flow({}).steps[0] },
          ],
        },
      }).success,
    ).toBe(false);

    expect(
      engagementCampaignInputSchema.safeParse({
        ...baseCampaign,
        questionFlow: flow({ nextStepId: "missing" }),
      }).success,
    ).toBe(false);

    expect(
      engagementCampaignInputSchema.safeParse({
        ...baseCampaign,
        questionFlow: flow({ options: [{ id: "a", label: { en: "A" } }] }),
      }).success,
    ).toBe(false);
  });

  it("validates batched events and caps the batch size", () => {
    const event = { eventType: "IMPRESSION" as const, campaignId: "c1" };
    expect(
      engagementEventBatchSchema.safeParse({
        sessionId: "session-1",
        visitorKey: "visitor-1",
        locale: "fr",
        device: "mobile",
        pagePath: "/services",
        events: [event],
      }).success,
    ).toBe(true);

    expect(
      engagementEventBatchSchema.safeParse({ sessionId: "s", events: [] }).success,
    ).toBe(false);
    expect(
      engagementEventBatchSchema.safeParse({
        sessionId: "s",
        events: Array.from({ length: 21 }, () => event),
      }).success,
    ).toBe(false);
    expect(
      engagementEventBatchSchema.safeParse({
        sessionId: "s",
        events: [{ eventType: "PAGE_HACK" }],
      }).success,
    ).toBe(false);
    expect(
      engagementEventBatchSchema.safeParse({
        sessionId: "s",
        events: [
          {
            eventType: "IMPRESSION",
            metadata: { note: "x".repeat(501) },
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("validates structured answers", () => {
    expect(
      engagementResponseSchema.safeParse({
        campaignId: "c1",
        sessionId: "s1",
        answers: [{ stepId: "goal", answer: ["a", "b"] }],
      }).success,
    ).toBe(true);
    const parsed = engagementResponseSchema.parse({
      campaignId: "c1",
      sessionId: "s1",
      answers: [{ stepId: "goal", question: "Goal?", answer: "more clients" }],
    });
    expect(parsed.completed).toBe(true);
    expect(
      engagementResponseSchema.safeParse({
        campaignId: "c1",
        sessionId: "s1",
        answers: [],
      }).success,
    ).toBe(false);
  });
});
