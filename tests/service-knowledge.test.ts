import { describe, expect, it } from "vitest";
import {
  buildServiceKnowledgeContext,
  getServiceFactsForPage,
  inferPageCategory,
  inferServiceSlugFromPath,
  isAcademyRelatedMessage,
  listPublishedServices,
  matchServicesForText,
  recommendServices,
  resolveServiceKnowledge,
} from "@/lib/ai/service-knowledge";

describe("verified service knowledge", () => {
  it("exposes the ten published teChia services", () => {
    expect(listPublishedServices()).toHaveLength(10);
    expect(resolveServiceKnowledge("seo")?.slug).toBe("seo");
    expect(resolveServiceKnowledge("SEO")?.slug).toBe("seo");
    expect(resolveServiceKnowledge("not-a-service")).toBeNull();
    expect(resolveServiceKnowledge(null)).toBeNull();
  });

  it("resolves a service slug from a service URL with or without locale", () => {
    expect(inferServiceSlugFromPath("/services/social-media-management")).toBe(
      "social-media-management",
    );
    expect(inferServiceSlugFromPath("/fr/services/seo?x=1")).toBe("seo");
    expect(inferServiceSlugFromPath("/services/unknown-service")).toBeNull();
    expect(inferServiceSlugFromPath("/contact")).toBeNull();
  });

  it("classifies page categories", () => {
    expect(inferPageCategory("/")).toBe("home");
    expect(inferPageCategory("/fr/cours")).toBe("academy");
    expect(inferPageCategory("/courses/checkout")).toBe("academy");
    expect(inferPageCategory("/services/seo")).toBe("services");
    expect(inferPageCategory("/contact")).toBe("contact");
    expect(inferPageCategory("/pricing")).toBe("pricing");
    expect(inferPageCategory("/random-page")).toBe("general");
  });

  it("detects academy-related questions in both languages", () => {
    expect(isAcademyRelatedMessage("Which course should I start with?")).toBe(true);
    expect(isAcademyRelatedMessage("Quelle formation me conseillez-vous ?")).toBe(true);
    expect(isAcademyRelatedMessage("I want a new website")).toBe(false);
    expect(isAcademyRelatedMessage("hello", "/courses")).toBe(true);
  });

  it("matches the most relevant services deterministically", () => {
    const ai = matchServicesForText("I need an AI chatbot for customer support");
    expect(ai[0]?.slug).toBe("ai-solutions");
    const seo = matchServicesForText("help me rank better on Google");
    expect(seo[0]?.slug).toBe("seo");
    const shop = matchServicesForText("I want an online shop with payment");
    expect(shop[0]?.slug).toBe("e-commerce-solutions");
    expect(matchServicesForText("")).toEqual([]);
  });

  it("boosts the service of the current page in recommendations", () => {
    const matches = recommendServices("Can you help with this?", {
      pagePath: "/services/social-media-management",
    });
    expect(matches[0]?.slug).toBe("social-media-management");
  });

  it("builds compact grounded context with only relevant details", () => {
    const result = buildServiceKnowledgeContext({
      locale: "en",
      message: "We need SEO and more organic traffic",
      pagePath: "/services/seo",
      maxServices: 2,
    });
    expect(result.selectedSlugs).toContain("seo");
    expect(result.selectedSlugs.length).toBeLessThanOrEqual(2);
    expect(result.context).toContain("VERIFIED TECHIA SERVICE KNOWLEDGE");
    expect(result.context).toContain("COMPLETE VERIFIED SERVICE INDEX");
    expect(result.context).toContain("SERVICE: SEO");
    // Only the selected services get full details; the rest stay in the index.
    expect(result.context.match(/SERVICE:/g)?.length).toBe(result.selectedSlugs.length);
  });

  it("localises context in French", () => {
    const result = buildServiceKnowledgeContext({
      locale: "fr",
      message: "J’ai besoin d’un site web",
    });
    expect(result.context).toMatch(/Connaissances|INDEX|vérifi/i);
    expect(result.selectedSlugs.length).toBeGreaterThan(0);
  });

  it("returns page facts for a service page", () => {
    const facts = getServiceFactsForPage("/services/seo", "fr");
    expect(facts?.slug).toBe("seo");
    expect(facts?.servicePath).toBe("/services/seo");
    expect(getServiceFactsForPage("/contact", "en")).toBeNull();
  });
});
