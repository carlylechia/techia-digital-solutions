import "server-only";

import type { Locale } from "@/content/site";
import {
  ACADEMY_KNOWLEDGE_SUMMARY,
  SERVICE_KNOWLEDGE,
  SERVICE_KNOWLEDGE_VERSION,
  localize,
  type ServiceKnowledgeEntry,
} from "@/content/service-knowledge";

export type ServiceMatch = {
  slug: string;
  score: number;
  matchedKeywords: string[];
};

export type ServiceContextInput = {
  locale: Locale;
  message: string;
  pagePath?: string | null;
  serviceSlug?: string | null;
  mode?: string | null;
  includeAcademy?: boolean;
  maxServices?: number;
};

const publishedServices = SERVICE_KNOWLEDGE.filter((entry) => entry.published).sort(
  (a, b) => b.priority - a.priority,
);

const serviceBySlug = new Map(publishedServices.map((entry) => [entry.slug, entry]));

const detailCache = new Map<string, string>();
const compactCache = new Map<string, string>();

export function normalizeMatchText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s+#-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function keywordMatches(normalizedMessage: string, keyword: string) {
  const normalizedKeyword = normalizeMatchText(keyword);
  if (!normalizedKeyword) return false;
  if (normalizedKeyword.includes(" ")) {
    return normalizedMessage.includes(normalizedKeyword);
  }
  // Short keywords need word boundaries (`ai` must not match `email`).
  if (normalizedKeyword.length <= 3) {
    return new RegExp(`(?:^|\\s)${escapeRegExp(normalizedKeyword)}(?:\\s|$)`).test(
      normalizedMessage,
    );
  }
  return normalizedMessage.includes(normalizedKeyword);
}

export function listPublishedServices() {
  return publishedServices;
}

export function resolveServiceKnowledge(slug: string | null | undefined) {
  if (!slug) return null;
  return serviceBySlug.get(slug.trim().toLowerCase()) ?? null;
}

export function inferServiceSlugFromPath(pathname: string | null | undefined) {
  if (!pathname) return null;
  const clean = pathname.split(/[?#]/)[0] || "";
  const match = clean.match(/(?:^|\/)services\/([a-z0-9-]+)/i);
  if (match) {
    const slug = match[1].toLowerCase();
    return serviceBySlug.has(slug) ? slug : null;
  }
  return null;
}

export function inferPageCategory(pathname: string | null | undefined) {
  const clean = (pathname || "/").split(/[?#]/)[0] || "/";
  if (/\/(courses|cours)(\/|$)/i.test(clean)) return "academy";
  if (/\/(pricing|offres|tarifs)(\/|$)/i.test(clean)) return "pricing";
  if (/\/(contact)(\/|$)/i.test(clean)) return "contact";
  if (/\/(start-project|request-quote)(\/|$)/i.test(clean)) return "project";
  if (/\/(ai-consultant)(\/|$)/i.test(clean)) return "ai-consultant";
  if (/\/(services)(\/|$)/i.test(clean)) return "services";
  if (/\/(solutions)(\/|$)/i.test(clean)) return "solutions";
  if (clean === "/" || /^\/(en|fr)?$/.test(clean)) return "home";
  return "general";
}

export function isAcademyRelatedMessage(message: string, pagePath?: string | null) {
  if (inferPageCategory(pagePath) === "academy") return true;
  const normalized = normalizeMatchText(message);
  return [
    "course",
    "courses",
    "pack",
    "academy",
    "learn",
    "learning",
    "training",
    "skill",
    "skills",
    "formation",
    "formations",
    "cours",
    "apprendre",
    "competence",
    "competences",
    "certificat",
    "certification",
    "study",
    "etudier",
  ].some((keyword) => keywordMatches(normalized, keyword));
}

export function matchServicesForText(
  message: string,
  options: { limit?: number; boostSlug?: string | null } = {},
): ServiceMatch[] {
  const normalized = normalizeMatchText(message || "");
  const matches: ServiceMatch[] = [];

  for (const entry of publishedServices) {
    let score = 0;
    const matchedKeywords: string[] = [];
    for (const keyword of entry.keywords) {
      if (keywordMatches(normalized, keyword)) {
        score += keyword.includes(" ") ? 4 : 2;
        matchedKeywords.push(keyword);
      }
    }
    const nameMatches = keywordMatches(normalized, normalizeMatchText(entry.name.en)) ||
      keywordMatches(normalized, normalizeMatchText(entry.name.fr));
    if (nameMatches) score += 5;
    if (options.boostSlug && entry.slug === options.boostSlug) score += 8;
    if (score > 0) {
      matches.push({ slug: entry.slug, score, matchedKeywords });
    }
  }

  return matches
    .sort((a, b) => b.score - a.score || (serviceBySlug.get(b.slug)?.priority ?? 0) - (serviceBySlug.get(a.slug)?.priority ?? 0))
    .slice(0, options.limit ?? 5);
}

export function recommendServices(message: string, options: { pagePath?: string | null; limit?: number } = {}) {
  const boostSlug = inferServiceSlugFromPath(options.pagePath);
  return matchServicesForText(message, { limit: options.limit ?? 4, boostSlug });
}

function buildDetails(entry: ServiceKnowledgeEntry, locale: Locale) {
  const cacheKey = `${SERVICE_KNOWLEDGE_VERSION}:${locale}:${entry.slug}`;
  const cached = detailCache.get(cacheKey);
  if (cached) return cached;

  const t = (value: { en: string; fr: string }) => localize(value, locale);
  const join = (items: Array<{ en: string; fr: string }>) =>
    items.map((item) => `- ${t(item)}`).join("\n");

  const details = [
    `SERVICE: ${t(entry.name)} (slug: ${entry.slug})`,
    `URL: ${entry.servicePath}`,
    `What it is: ${t(entry.shortDescription)}`,
    `How teChia approaches it: ${t(entry.detailedDescription)}`,
    `Problems it addresses:\n${join(entry.problemsAddressed)}`,
    `Best fit for:\n${join(entry.targetCustomerTypes)}`,
    `Typical use cases:\n${join(entry.businessUseCases)}`,
    `Typical deliverables:\n${join(entry.deliverables)}`,
    `Business benefits:\n${join(entry.benefits)}`,
    `Relevant complementary services: ${entry.complementaryServices.join(", ")}`,
    `Related solutions:\n${join(entry.relatedSolutions)}`,
    `Typical project requirements:\n${join(entry.typicalProjectRequirements)}`,
    `Pricing guidance: ${t(entry.pricingNote)}`,
    `FAQs:\n${entry.faqs
      .map((faq) => `- Q: ${t(faq.question)}\n  A: ${t(faq.answer)}`)
      .join("\n")}`,
    `Limits and exclusions:\n${join(entry.limitations)}`,
    `Suggested CTA: ${t(entry.cta)}`,
  ].join("\n\n");

  detailCache.set(cacheKey, details);
  return details;
}

export function getCompactServiceCatalogue(locale: Locale) {
  const cached = compactCache.get(`${SERVICE_KNOWLEDGE_VERSION}:${locale}`);
  if (cached) return cached;

  const lines = publishedServices.map(
    (entry) =>
      `- ${localize(entry.name, locale)} (${entry.slug}): ${localize(entry.shortDescription, locale)} [${entry.servicePath}]`,
  );
  const text = [
    `teChia verified service index (version ${SERVICE_KNOWLEDGE_VERSION}):`,
    ...lines,
  ].join("\n");
  compactCache.set(`${SERVICE_KNOWLEDGE_VERSION}:${locale}`, text);
  return text;
}

export function getServiceFactsForPage(pagePath: string | null | undefined, locale: Locale) {
  const slug = inferServiceSlugFromPath(pagePath);
  const entry = resolveServiceKnowledge(slug);
  if (!entry) return null;
  return {
    slug: entry.slug,
    name: localize(entry.name, locale),
    shortDescription: localize(entry.shortDescription, locale),
    servicePath: entry.servicePath,
  };
}

/**
 * Builds the compact, versioned service-knowledge block sent with an AI request.
 * Only relevant services receive full details; the rest stay as a compact index
 * so token usage stays predictable and the model never sees stale prices.
 */
export function buildServiceKnowledgeContext(input: ServiceContextInput) {
  const {
    locale,
    message,
    pagePath,
    serviceSlug,
    mode,
    includeAcademy = false,
    maxServices = 3,
  } = input;

  const pageSlug = inferServiceSlugFromPath(pagePath);
  const boostSlug = resolveServiceKnowledge(serviceSlug)?.slug ?? pageSlug;
  const matches = matchServicesForText(message, {
    boostSlug,
    limit: Math.max(1, Math.min(maxServices, 4)),
  });

  const selectedSlugs: string[] = [];
  const push = (slug: string | null | undefined) => {
    if (!slug || !serviceBySlug.has(slug) || selectedSlugs.includes(slug)) return;
    if (selectedSlugs.length >= maxServices) return;
    selectedSlugs.push(slug);
  };

  if (boostSlug) push(boostSlug);
  for (const match of matches) push(match.slug);

  // If the visitor is on a focused service page, adding one genuinely relevant
  // complement helps the agent explain the next step without overwhelming them.
  if (boostSlug && selectedSlugs.length < maxServices) {
    const base = serviceBySlug.get(boostSlug);
    for (const complement of base?.complementaryServices ?? []) {
      const matchedComplement = matches.find((match) => match.slug === complement);
      if (matchedComplement) push(complement);
    }
  }

  // For a vague question with no service signal, keep the index only and include
  // the higher-priority services so the model can ask a better question.
  if (selectedSlugs.length === 0) {
    for (const entry of publishedServices.slice(0, 3)) push(entry.slug);
  }

  const sections: string[] = [
    `VERIFIED TECHIA SERVICE KNOWLEDGE (version ${SERVICE_KNOWLEDGE_VERSION})`,
    "Use this as the source of truth for teChia services. Only describe verified capabilities. For anything not listed or confirmed, say what is needed and offer a consultation rather than inventing facts.",
  ];

  if (matches.length > 0) {
    sections.push(
      "Likely relevant services (deterministic keyword match): " +
        matches
          .map((match) => {
            const entry = serviceBySlug.get(match.slug);
            return entry ? `${match.slug} (${localize(entry.name, locale)})` : match.slug;
          })
          .join("; "),
    );
  }

  if (pageSlug) {
    const pageEntry = serviceBySlug.get(pageSlug);
    if (pageEntry) {
      sections.push(
        `Current page service context: ${localize(pageEntry.name, locale)} (${pageSlug}).`,
      );
    }
  }

  sections.push("DETAILED SERVICE KNOWLEDGE FOR THIS REQUEST:");
  for (const slug of selectedSlugs) {
    const entry = serviceBySlug.get(slug);
    if (entry) sections.push(buildDetails(entry, locale));
  }

  sections.push("COMPLETE VERIFIED SERVICE INDEX:");
  sections.push(getCompactServiceCatalogue(locale));

  if (includeAcademy) {
    sections.push(
      `DIGITAL ACADEMY (capability summary only): ${localize(ACADEMY_KNOWLEDGE_SUMMARY, locale)}`,
    );
  } else if (mode === "CONSULTANT" || mode === "SERVICE_DISCOVERY" || mode === "WELCOME") {
    sections.push(
      `DIGITAL ACADEMY: teChia Digital Academy offers published courses and course packs at /courses. Do not invent course details; only discuss the live published catalogue when the visitor asks about learning or the live catalog is provided.`,
    );
  }

  return {
    context: sections.join("\n\n"),
    selectedSlugs,
    matches,
  };
}
