import { describe, expect, it } from "vitest";
import { scoreLead } from "@/lib/ai/lead-scoring";

describe("deterministic lead scoring", () => {
  it("returns COLD for an empty lead", () => {
    const result = scoreLead({});
    expect(result.score).toBe("COLD");
    expect(result.points).toBe(0);
    expect(result.evidence).toEqual([]);
  });

  it("never marks a lead HOT without a contact channel", () => {
    const result = scoreLead({
      name: "Ada",
      companyName: "Analytical Engines",
      industry: "Technology",
      serviceInterest: "AI Solutions",
      budgetRange: "2,000,000 FCFA",
      timeline: "This month",
      projectSummary:
        "We need an AI assistant for customer support and we want a proposal and demo as soon as possible.",
      messages: ["Can we buy this week? Please call me."],
    });
    expect(result.score).not.toBe("HOT");
    expect(result.evidence.some((item) => item.signal === "valid_email")).toBe(false);
  });

  it("marks a fully qualified, contactable lead HOT with evidence", () => {
    const result = scoreLead({
      name: "Ada Lovelace",
      email: "ada@example.com",
      phone: "+237 6 70 00 00 00",
      companyName: "Analytical Engines",
      industry: "Technology",
      serviceInterest: "AI Solutions",
      budgetRange: "2,500,000 FCFA",
      timeline: "Within 6 weeks",
      projectSummary:
        "We want to deploy an AI support assistant for our SaaS business and need a proposal and demo.",
      messages: ["Please call me to discuss the quote."],
    });
    expect(result.score).toBe("HOT");
    expect(result.points).toBeGreaterThanOrEqual(60);
    const signals = result.evidence.map((item) => item.signal);
    expect(signals).toContain("valid_email");
    expect(signals).toContain("budget_high");
    expect(signals).toContain("timeline");
    expect(signals).toContain("consultation_intent");
  });

  it("keeps evidence points equal to the total", () => {
    const result = scoreLead({
      email: "test@example.com",
      serviceInterest: "SEO",
      projectSummary: "We need better organic visibility for our business website.",
    });
    const sum = result.evidence.reduce((total, item) => total + item.points, 0);
    expect(sum).toBe(result.points);
  });

  it("credits course purchases as concrete intent", () => {
    const withPurchase = scoreLead({
      email: "buyer@example.com",
      serviceInterest: "Course purchase: Digital Skills Pack",
      projectSummary: "Selected a course pack.",
      isCoursePurchase: true,
    });
    const withoutPurchase = scoreLead({
      email: "buyer@example.com",
      serviceInterest: "Course purchase: Digital Skills Pack",
      projectSummary: "Selected a course pack.",
    });
    expect(withPurchase.points).toBeGreaterThan(withoutPurchase.points);
    expect(withPurchase.evidence.some((item) => item.signal === "course_purchase_intent")).toBe(true);
  });

  it("ranks a larger budget above a smaller one", () => {
    const base = {
      email: "owner@example.com",
      serviceInterest: "Website Design & Development",
      projectSummary: "We want a new website for our business.",
    };
    const small = scoreLead({ ...base, budgetRange: "150,000 FCFA" });
    const large = scoreLead({ ...base, budgetRange: "3,000,000 FCFA" });
    expect(large.points).toBeGreaterThan(small.points);
  });

  it("treats a vague timeline as no timeline", () => {
    const result = scoreLead({ timeline: "Not sure" });
    expect(result.evidence.some((item) => item.signal === "timeline")).toBe(false);
  });
});
