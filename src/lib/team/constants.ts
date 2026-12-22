import type { Locale } from "@/content/site";

export const TEAM_PAGE_SIZE = 12;
export const TEAM_PUBLIC_REVALIDATE_SECONDS = 300;

export const TEAM_RELATIONSHIP_TYPES = [
  "CORE_TEAM",
  "EMPLOYEE",
  "FREELANCE",
  "INDEPENDENT_CONTRACTOR",
  "STRATEGIC_PARTNER",
] as const;
export type TeamRelationshipTypeValue = (typeof TEAM_RELATIONSHIP_TYPES)[number];

export const TEAM_AVAILABILITY_STATUSES = [
  "AVAILABLE",
  "LIMITED_AVAILABILITY",
  "UNAVAILABLE",
  "NOT_DISCLOSED",
] as const;
export type TeamAvailabilityStatusValue = (typeof TEAM_AVAILABILITY_STATUSES)[number];

export const TEAM_PUBLICATION_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type TeamPublicationStatusValue = (typeof TEAM_PUBLICATION_STATUSES)[number];

export const TEAM_RELATIONSHIP_LABELS: Record<TeamRelationshipTypeValue, string> = {
  CORE_TEAM: "Core team",
  EMPLOYEE: "Employee",
  FREELANCE: "Freelance",
  INDEPENDENT_CONTRACTOR: "Independent contractor",
  STRATEGIC_PARTNER: "Strategic partner",
};

export const TEAM_PUBLICATION_LABELS: Record<TeamPublicationStatusValue, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

/**
 * Administrative relationship wording. Never rendered on public pages: the
 * relationship type is an internal classification, not a public claim.
 */
export const TEAM_RELATIONSHIP_DESCRIPTIONS: Record<TeamRelationshipTypeValue, string> = {
  CORE_TEAM: "Long-term core team member",
  EMPLOYEE: "Salaried team member",
  FREELANCE: "Independent professional collaborating on projects",
  INDEPENDENT_CONTRACTOR: "Contractor engaged for specific work",
  STRATEGIC_PARTNER: "Partner organisation or specialist collaborator",
};

export const TEAM_SOCIAL_PLATFORMS = [
  "LINKEDIN",
  "GITHUB",
  "BEHANCE",
  "DRIBBBLE",
  "WEBSITE",
  "X",
  "INSTAGRAM",
  "YOUTUBE",
  "MEDIUM",
  "OTHER",
] as const;
export type TeamSocialPlatformValue = (typeof TEAM_SOCIAL_PLATFORMS)[number];

export const TEAM_SOCIAL_PLATFORM_LABELS: Record<TeamSocialPlatformValue, string> = {
  LINKEDIN: "LinkedIn",
  GITHUB: "GitHub",
  BEHANCE: "Behance",
  DRIBBBLE: "Dribbble",
  WEBSITE: "Website",
  X: "X",
  INSTAGRAM: "Instagram",
  YOUTUBE: "YouTube",
  MEDIUM: "Medium",
  OTHER: "Other link",
};

/** Whitelisted department icon keys. Rendered through a fixed icon map. */
export const TEAM_DEPARTMENT_ICONS = [
  "palette",
  "code",
  "megaphone",
  "pen-tool",
  "briefcase",
  "sparkles",
  "layers",
  "target",
  "globe",
  "lightbulb",
] as const;
export type TeamDepartmentIconValue = (typeof TEAM_DEPARTMENT_ICONS)[number];

export const TEAM_DEPARTMENT_ICON_LABELS: Record<TeamDepartmentIconValue, string> = {
  palette: "Design palette",
  code: "Engineering code",
  megaphone: "Marketing megaphone",
  "pen-tool": "Creative pen",
  briefcase: "Strategy briefcase",
  sparkles: "Sparkles",
  layers: "Layers",
  target: "Target",
  globe: "Globe",
  lightbulb: "Lightbulb",
};

export const TEAM_AVAILABILITY_COPY: Record<
  Locale,
  Record<TeamAvailabilityStatusValue, string>
> = {
  en: {
    AVAILABLE: "Available for new projects",
    LIMITED_AVAILABILITY: "Limited availability",
    UNAVAILABLE: "Currently unavailable",
    NOT_DISCLOSED: "",
  },
  fr: {
    AVAILABLE: "Disponible pour de nouveaux projets",
    LIMITED_AVAILABILITY: "Disponibilité limitée",
    UNAVAILABLE: "Indisponible actuellement",
    NOT_DISCLOSED: "",
  },
};

export function getTeamIndexPath(locale: Locale) {
  return `/${locale}/team`;
}

export function getTeamMemberPath(locale: Locale, slug: string) {
  return `/${locale}/team/${encodeURIComponent(slug)}`;
}

export function getTeamInquiryHref(locale: Locale, slug: string) {
  void locale;
  if (!slug) return "/start-project";
  const query = new URLSearchParams({ team: slug }).toString();
  return `/start-project?${query}`;
}

export function slugifyTeamValue(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 120)
    .replace(/-+$/g, "");
}

export function normalizeTeamSlug(value: string) {
  return slugifyTeamValue(value);
}

export const TEAM_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
