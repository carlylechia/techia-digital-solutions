import { describe, expect, it } from "vitest";
import {
  buildFallbackEmail,
  buildIndustryLens,
  buildOpportunityBrief,
  getCandidateAngles,
  reviewGeneratedEmail,
  selectEmailAngle,
  type OpportunityBrief,
} from "../src/lib/outreach/opportunity-brief";
import { buildEmailUserPrompt } from "../src/lib/outreach/prompts";
import type { ScoringEvidence } from "../src/lib/outreach/scoring";

const evidence = (overrides: Partial<ScoringEvidence> = {}): ScoringEvidence => ({
  hasWebsite: true,
  https: true,
  titlePresent: true,
  metaDescriptionPresent: true,
  h1Present: true,
  viewportPresent: true,
  canonicalPresent: true,
  mobileIndicators: true,
  contactMethods: 2,
  hasBooking: true,
  hasQuoteOrForm: true,
  hasEcommerce: false,
  hasCatalogue: true,
  clearCallToAction: true,
  socialLinks: 2,
  trustSignals: 1,
  testimonials: 1,
  leadCaptureForm: true,
  hasGoogleListing: true,
  googleReviewCount: 18,
  googleRating: 4.6,
  reviewResponseRate: 0.5,
  industryKeywordsInContent: true,
  localAreaSignals: 2,
  serviceKeywordsInContent: 3,
  hoursOrLocationInfo: true,
  repetitiveContentBlocks: 0,
  existingChatOrAutomation: false,
  enterpriseSignals: 0,
  hasPropertyListings: false,
  hasPropertyEnquiry: false,
  hasPhoneCta: true,
  hasWhatsAppCta: false,
  hasViewingRequest: false,
  hasLocationInfo: true,
  hasServicesListed: true,
  hasAgentProfiles: false,
  hasPropertyReviews: false,
  ...overrides,
});

const briefFor = (
  overrides: Partial<ScoringEvidence> = {},
  extra: { industry?: string; preferredService?: string; angleSeed?: string } = {},
): OpportunityBrief =>
  buildOpportunityBrief({
    businessName: "Ada Bakery",
    city: "Douala",
    industry: extra.industry ?? "bakery",
    evidence: evidence(overrides),
    preferredService: extra.preferredService,
    angleSeed: extra.angleSeed,
  });

const senderName = "Carlyle Chia";

describe("outreach email intelligence", () => {
  it("exposes a strategic angle, candidate angles, growth stack and industry lens", () => {
    const brief = briefFor({ leadCaptureForm: false, hasBooking: false });

    expect(brief.angle.id).toBeTruthy();
    expect(brief.angleCandidates[0].id).toBe(brief.angle.id);
    expect(brief.angleCandidates.length).toBeGreaterThanOrEqual(1);
    expect(brief.angle.value.length).toBeGreaterThan(20);
    expect(brief.industryLens).toMatch(/menu|reserve|order/i);
    expect(brief.growthStack.length).toBeGreaterThan(0);
    expect(brief.growthStack.length).toBeLessThanOrEqual(3);
  });

  it("maps candidate angles to the proven gap and service", () => {
    const angles = getCandidateAngles({
      primaryGapId: "no_lead_capture",
      service: "LEAD_CAPTURE",
    });
    const ids = angles.map((angle) => angle.id);
    expect(ids).toContain("missed_enquiries");

    const seoAngles = getCandidateAngles({
      primaryGapId: "no_meta_description",
      service: "SEO_AND_GOOGLE_VISIBILITY",
    });
    expect(seoAngles.map((angle) => angle.id)).toContain("local_visibility");
  });

  it("rotates deterministically with the seed", () => {
    const first = selectEmailAngle({
      primaryGapId: "no_lead_capture",
      service: "LEAD_CAPTURE",
      seed: "stable-seed",
    });
    const second = selectEmailAngle({
      primaryGapId: "no_lead_capture",
      service: "LEAD_CAPTURE",
      seed: "stable-seed",
    });
    expect(first.angle.id).toBe(second.angle.id);

    const seeds = ["a", "b", "c", "d", "e", "f"];
    const chosen = new Set(
      seeds.map(
        (seed) =>
          selectEmailAngle({
            primaryGapId: "no_lead_capture",
            service: "LEAD_CAPTURE",
            seed,
          }).angle.id,
      ),
    );
    expect(chosen.size).toBeGreaterThan(1);
  });

  it("keeps the growth stack unique, capped and away from the primary service", () => {
    const brief = briefFor({
      leadCaptureForm: false,
      hasBooking: false,
      metaDescriptionPresent: false,
    });
    const services = brief.growthStack.map((item) => item.service);
    expect(services).not.toContain(brief.service);
    expect(new Set(services).size).toBe(services.length);
    expect(services.length).toBeLessThanOrEqual(3);
    expect(brief.growthStack.every((item) => item.playbook.deliverables.length > 0)).toBe(true);
  });

  it("writes a general industry lens per sector without asserting facts", () => {
    const bakery = buildIndustryLens("bakery");
    const legal = buildIndustryLens("law firm");
    const generic = buildIndustryLens(null);
    expect(bakery).not.toBe(legal);
    expect(legal).toMatch(/trust/i);
    expect(generic).toMatch(/potential customer/i);
    expect(bakery).not.toMatch(/Ada Bakery/);
  });

  it("builds a prompt with angle, industry lens, customer value and wider capabilities", () => {
    const brief = briefFor({ leadCaptureForm: false, hasBooking: false });
    const prompt = buildEmailUserPrompt({
      business: "Ada Bakery",
      city: "Douala",
      industry: "bakery",
      brief,
      messageType: "INITIAL",
      senderName,
    });

    expect(prompt).toContain("## The marketing angle to lead with");
    expect(prompt).toContain(brief.angle.label);
    expect(prompt).toContain("## Industry lens");
    expect(prompt).toContain("## What the prospect's customer gets");
    expect(prompt).toContain("## Wider teChia capabilities");
    expect(prompt).toContain("Name at most three teChia capabilities");
    expect(prompt).toContain("At least one sentence must be about the prospect's customer");
    expect(prompt).toContain("Do not invent a problem, a number, a review");
    expect(prompt).toContain('"subject": ""');
  });

  it("includes the previous draft when regenerating and asks for real variation", () => {
    const brief = briefFor({ leadCaptureForm: false }, { angleSeed: "message-1:regenerate" });
    const prompt = buildEmailUserPrompt({
      business: "Ada Bakery",
      city: "Douala",
      industry: "bakery",
      brief,
      messageType: "FOLLOW_UP_1",
      senderName,
      previousEmail: { subject: "A simpler enquiry path", body: "Hello Ada Bakery team, ..." },
    });

    expect(prompt).toContain("## Previous draft (regenerate)");
    expect(prompt).toContain("A simpler enquiry path");
    expect(prompt).toMatch(/genuinely different email/i);
    expect(prompt).toMatch(/different opening, different structure/i);
  });

  it("keeps the grounded fallback passing the quality gate for every stage", () => {
    const brief = briefFor({ leadCaptureForm: false, hasBooking: false });
    for (const messageType of ["INITIAL", "FOLLOW_UP_1", "FOLLOW_UP_2"] as const) {
      const draft = buildFallbackEmail({ brief, messageType, senderName });
      expect(
        reviewGeneratedEmail({ ...draft, brief, messageType, senderName }),
        messageType,
      ).toEqual([]);
    }
  });

  it("rejects a catalogue dump that names four or more services", () => {
    const brief = briefFor({ leadCaptureForm: false });
    const base = buildFallbackEmail({ brief, messageType: "INITIAL", senderName });
    const issues = reviewGeneratedEmail({
      ...base,
      body: `${base.body}\n\nWe also cover Professional website, Lead capture and enquiry flow, SEO and Google visibility, Booking and quote system.`,
      brief,
      messageType: "INITIAL",
      senderName,
    });
    expect(issues).toContain("service_dump");
  });
});
