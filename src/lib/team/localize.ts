import type { Locale } from "@/content/site";
import {
  TEAM_AVAILABILITY_COPY,
  type TeamAvailabilityStatusValue,
} from "./constants";
import { normalizeSafeExternalUrl, normalizeSafeImageUrl } from "./validation";

/**
 * Deliberate bilingual fallback: the requested language is used when present,
 * otherwise the other language is shown. Nothing is ever machine-translated or
 * fabricated at render time.
 */
export function pickLocalizedText(
  locale: Locale,
  en?: string | null,
  fr?: string | null,
): string {
  const english = (en || "").trim();
  const french = (fr || "").trim();
  return locale === "fr" ? french || english : english || french;
}

export function pickOptionalLocalizedText(
  locale: Locale,
  en?: string | null,
  fr?: string | null,
): string | null {
  const value = pickLocalizedText(locale, en, fr);
  return value.length ? value : null;
}

export type PublicTeamSkill = {
  name: string;
  slug: string;
  category: string | null;
  isFeatured: boolean;
  proficiencyLevel: string | null;
};

export type PublicTeamCard = {
  id: string;
  slug: string;
  displayName: string;
  professionalTitle: string;
  shortBio: string;
  profileImageUrl: string | null;
  profileImageAlt: string;
  isFeatured: boolean;
  isFounder: boolean;
  department: { name: string; slug: string } | null;
  skills: PublicTeamSkill[];
  availability: string | null;
};

export type PublicTeamGalleryImage = {
  url: string;
  alt: string;
};

export type PublicTeamPortfolioItem = {
  id: string;
  slug: string;
  title: string;
  description: string;
  role: string | null;
  projectUrl: string | null;
  repositoryUrl: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string;
  galleryImages: PublicTeamGalleryImage[];
  technologies: string[];
  completionDate: string | null;
  isFeatured: boolean;
  caseStudies: Array<{ slug: string; title: string }>;
};

export type PublicTeamExperience = {
  id: string;
  organization: string;
  position: string;
  description: string | null;
  location: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
};

export type PublicTeamEducation = {
  id: string;
  institution: string;
  qualification: string;
  fieldOfStudy: string | null;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  credentialUrl: string | null;
};

export type PublicTeamCertification = {
  id: string;
  name: string;
  issuingOrganization: string;
  issueDate: string | null;
  expiryDate: string | null;
  credentialId: string | null;
  credentialUrl: string | null;
  description: string | null;
};

export type PublicTeamSocialLink = {
  id: string;
  platform: string;
  label: string;
  url: string;
};

export type PublicTeamMemberProfile = PublicTeamCard & {
  coverImageUrl: string | null;
  coverImageAlt: string;
  location: string | null;
  country: string | null;
  yearsOfExperience: number | null;
  biography: string | null;
  philosophy: string | null;
  experiences: PublicTeamExperience[];
  educations: PublicTeamEducation[];
  certifications: PublicTeamCertification[];
  portfolioItems: PublicTeamPortfolioItem[];
  socialLinks: PublicTeamSocialLink[];
};

type DepartmentRow = {
  nameEn: string;
  nameFr: string;
  slug: string;
  isActive?: boolean;
};

type SkillRow = {
  isFeatured: boolean;
  proficiencyLevel?: string | null;
  skill: { name: string; slug: string; category?: string | null };
};

type CardRow = {
  id: string;
  slug: string;
  displayName: string;
  professionalTitleEn: string;
  professionalTitleFr: string | null;
  shortBioEn: string;
  shortBioFr: string | null;
  profileImageUrl: string | null;
  profileImageAlt: string | null;
  isFeatured: boolean;
  isFounder: boolean;
  availabilityStatus: TeamAvailabilityStatusValue;
  department: DepartmentRow | null;
  skills: SkillRow[];
};

function safeImage(value: string | null | undefined) {
  if (!value) return null;
  return normalizeSafeImageUrl(value);
}

function parseGalleryImages(raw: unknown): PublicTeamGalleryImage[] {
  if (!Array.isArray(raw)) return [];
  const images: PublicTeamGalleryImage[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as { url?: unknown; alt?: unknown };
    if (typeof record.url !== "string") continue;
    const url = normalizeSafeImageUrl(record.url);
    if (!url) continue;
    images.push({
      url,
      alt: typeof record.alt === "string" ? record.alt.trim().slice(0, 200) : "",
    });
  }
  return images.slice(0, 12);
}

function mapDepartment(locale: Locale, department: DepartmentRow | null) {
  if (!department || department.isActive === false) return null;
  return {
    name: pickLocalizedText(locale, department.nameEn, department.nameFr),
    slug: department.slug,
  };
}

function mapSkills(locale: Locale, skills: SkillRow[]): PublicTeamSkill[] {
  return skills.map((entry) => ({
    name: entry.skill.name,
    slug: entry.skill.slug,
    category: entry.skill.category || null,
    isFeatured: entry.isFeatured,
    proficiencyLevel: entry.proficiencyLevel || null,
  })).filter((skill) => skill.name.length > 0);
}

function mapAvailability(locale: Locale, status: TeamAvailabilityStatusValue) {
  const label = TEAM_AVAILABILITY_COPY[locale][status];
  return label ? label : null;
}

export function toPublicTeamCard(locale: Locale, row: CardRow): PublicTeamCard {
  return {
    id: row.id,
    slug: row.slug,
    displayName: row.displayName,
    professionalTitle: pickLocalizedText(locale, row.professionalTitleEn, row.professionalTitleFr),
    shortBio: pickLocalizedText(locale, row.shortBioEn, row.shortBioFr),
    profileImageUrl: safeImage(row.profileImageUrl),
    profileImageAlt: row.profileImageAlt?.trim() || row.displayName,
    isFeatured: row.isFeatured,
    isFounder: row.isFounder,
    department: mapDepartment(locale, row.department),
    skills: mapSkills(locale, row.skills),
    availability: mapAvailability(locale, row.availabilityStatus),
  };
}

type FullRow = CardRow & {
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  location: string | null;
  country: string | null;
  yearsOfExperience: number | null;
  biographyEn: string | null;
  biographyFr: string | null;
  philosophyEn: string | null;
  philosophyFr: string | null;
  experiences: Array<{
    id: string;
    organization: string;
    positionEn: string;
    positionFr: string | null;
    descriptionEn: string | null;
    descriptionFr: string | null;
    location: string | null;
    startDate: Date;
    endDate: Date | null;
    isCurrent: boolean;
  }>;
  educations: Array<{
    id: string;
    institution: string;
    qualificationEn: string;
    qualificationFr: string | null;
    fieldOfStudy: string | null;
    descriptionEn: string | null;
    descriptionFr: string | null;
    startDate: Date | null;
    endDate: Date | null;
    credentialUrl: string | null;
  }>;
  certifications: Array<{
    id: string;
    name: string;
    issuingOrganization: string;
    issueDate: Date | null;
    expiryDate: Date | null;
    credentialId: string | null;
    credentialUrl: string | null;
    description: string | null;
  }>;
  portfolioItems: Array<{
    id: string;
    slug: string;
    titleEn: string;
    titleFr: string | null;
    descriptionEn: string;
    descriptionFr: string | null;
    roleEn: string | null;
    roleFr: string | null;
    projectUrl: string | null;
    repositoryUrl: string | null;
    coverImageUrl: string | null;
    coverImageAlt: string | null;
    galleryImages: unknown;
    technologies: string[];
    completionDate: Date | null;
    isFeatured: boolean;
    caseStudies: Array<{ caseStudy: { slug: string; title: string; published: boolean } }>;
  }>;
  socialLinks: Array<{
    id: string;
    platform: string;
    label: string | null;
    url: string;
  }>;
};

function isoDate(value: Date | null | undefined) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toPublicTeamProfile(locale: Locale, row: FullRow): PublicTeamMemberProfile {
  const card = toPublicTeamCard(locale, row);
  return {
    ...card,
    coverImageUrl: safeImage(row.coverImageUrl),
    coverImageAlt: row.coverImageAlt?.trim() || `${row.displayName} cover image`,
    location: row.location?.trim() || null,
    country: row.country?.trim() || null,
    yearsOfExperience: row.yearsOfExperience ?? null,
    biography: pickOptionalLocalizedText(locale, row.biographyEn, row.biographyFr),
    philosophy: pickOptionalLocalizedText(locale, row.philosophyEn, row.philosophyFr),
    experiences: row.experiences.map((experience) => ({
      id: experience.id,
      organization: experience.organization,
      position: pickLocalizedText(locale, experience.positionEn, experience.positionFr),
      description: pickOptionalLocalizedText(locale, experience.descriptionEn, experience.descriptionFr),
      location: experience.location?.trim() || null,
      startDate: isoDate(experience.startDate) || "",
      endDate: isoDate(experience.endDate),
      isCurrent: experience.isCurrent,
    })),
    educations: row.educations.map((education) => ({
      id: education.id,
      institution: education.institution,
      qualification: pickLocalizedText(locale, education.qualificationEn, education.qualificationFr),
      fieldOfStudy: education.fieldOfStudy?.trim() || null,
      description: pickOptionalLocalizedText(locale, education.descriptionEn, education.descriptionFr),
      startDate: isoDate(education.startDate),
      endDate: isoDate(education.endDate),
      credentialUrl: education.credentialUrl ? normalizeSafeExternalUrl(education.credentialUrl) : null,
    })),
    certifications: row.certifications.map((certification) => ({
      id: certification.id,
      name: certification.name,
      issuingOrganization: certification.issuingOrganization,
      issueDate: isoDate(certification.issueDate),
      expiryDate: isoDate(certification.expiryDate),
      credentialId: certification.credentialId?.trim() || null,
      credentialUrl: certification.credentialUrl ? normalizeSafeExternalUrl(certification.credentialUrl) : null,
      description: certification.description?.trim() || null,
    })),
    portfolioItems: row.portfolioItems.map((item) => ({
      id: item.id,
      slug: item.slug,
      title: pickLocalizedText(locale, item.titleEn, item.titleFr),
      description: pickLocalizedText(locale, item.descriptionEn, item.descriptionFr),
      role: pickOptionalLocalizedText(locale, item.roleEn, item.roleFr),
      projectUrl: item.projectUrl ? normalizeSafeExternalUrl(item.projectUrl) : null,
      repositoryUrl: item.repositoryUrl ? normalizeSafeExternalUrl(item.repositoryUrl) : null,
      coverImageUrl: safeImage(item.coverImageUrl),
      coverImageAlt: item.coverImageAlt?.trim() || pickLocalizedText(locale, item.titleEn, item.titleFr),
      galleryImages: parseGalleryImages(item.galleryImages),
      technologies: item.technologies.filter((technology) => typeof technology === "string" && technology.trim().length > 0).slice(0, 30),
      completionDate: isoDate(item.completionDate),
      isFeatured: item.isFeatured,
      caseStudies: item.caseStudies
        .filter((link) => link.caseStudy?.published)
        .map((link) => ({ slug: link.caseStudy.slug, title: link.caseStudy.title })),
    })),
    socialLinks: row.socialLinks
      .map((link) => {
        const url = normalizeSafeExternalUrl(link.url);
        if (!url) return null;
        return {
          id: link.id,
          platform: link.platform,
          label: link.label?.trim() || link.platform,
          url,
        };
      })
      .filter((link): link is PublicTeamSocialLink => link !== null),
  };
}

/** Ordered list of featured skills first, used for card badges. */
export function highlightSkills(skills: PublicTeamSkill[], limit = 3) {
  const sorted = [...skills].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  return sorted.slice(0, limit);
}

/** Split a plain-text biography into paragraphs without interpreting HTML. */
export function toParagraphs(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}
