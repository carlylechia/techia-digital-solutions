import { z } from "zod";
import {
  TEAM_AVAILABILITY_STATUSES,
  TEAM_DEPARTMENT_ICONS,
  TEAM_PUBLICATION_STATUSES,
  TEAM_RELATIONSHIP_TYPES,
  TEAM_SLUG_PATTERN,
  TEAM_SOCIAL_PLATFORMS,
} from "./constants";

/**
 * Safe external URL validation for professional links. Only public HTTPS
 * destinations are accepted: no credentials, no IP literals, no private or
 * local hostnames and no dangerous schemes (javascript:, data:, file:, …).
 */
export function normalizeSafeExternalUrl(value: string): string | null {
  const clean = value.trim();
  if (!clean || clean.length > 500) return null;
  let url: URL;
  try {
    url = new URL(clean);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || !host.includes(".")) return null;
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) return null;
  // Reject IPv4 / IPv6 literals: professional profiles must point at domains.
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(":") || host.startsWith("[")) return null;
  const blocked = ["10.", "127.", "169.254.", "192.168.", "0."];
  if (blocked.some((prefix) => host.startsWith(prefix))) return null;
  const private172 = host.match(/^172\.(\d{1,3})\./);
  if (private172) {
    const second = Number(private172[1]);
    if (second >= 16 && second <= 31) return null;
  }
  return url.toString();
}

export function isSafeExternalUrl(value: string) {
  return normalizeSafeExternalUrl(value) !== null;
}

/**
 * Image URLs may be uploaded Cloudinary delivery URLs (https) or a local
 * site-relative path. Everything else is rejected.
 */
export function normalizeSafeImageUrl(value: string): string | null {
  const clean = value.trim();
  if (!clean || clean.length > 800) return null;
  if (clean.startsWith("/") && !clean.startsWith("//") && !clean.includes("\\")) {
    if (clean.startsWith("/admin") || clean.startsWith("/api")) return null;
    return clean;
  }
  return normalizeSafeExternalUrl(clean);
}

export function isSafeImageUrl(value: string) {
  return normalizeSafeImageUrl(value) !== null;
}

const emptyToNull = (value: unknown) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length ? trimmed : null;
  }
  return value;
};

function nullableText(max: number) {
  return z.preprocess(emptyToNull, z.string().max(max).nullable());
}

function requiredText(min: number, max: number) {
  return z.string().trim().min(min).max(max);
}

function nullableDate() {
  return z.preprocess((value) => {
    if (value === null || value === undefined || value === "") return null;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    if (typeof value !== "string") return null;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, z.date().nullable());
}

function requiredDate() {
  return z.preprocess((value) => {
    if (value === null || value === undefined || value === "") return undefined;
    if (value instanceof Date) return value;
    if (typeof value !== "string") return undefined;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
  }, z.date({ error: "A valid date is required." }));
}

function nullableInt(min: number, max: number) {
  return z.preprocess((value) => {
    if (value === null || value === undefined || value === "") return null;
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }, z.number().int().min(min).max(max).nullable());
}

function orderField() {
  return z.preprocess((value) => {
    if (value === null || value === undefined || value === "") return 0;
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }, z.number().int().min(0).max(9999));
}

function booleanField() {
  return z.preprocess((value) => {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") return ["true", "on", "1", "yes"].includes(value.toLowerCase());
    return false;
  }, z.boolean());
}

function nullableUrlField() {
  return z.preprocess((value) => {
    const clean = emptyToNull(value);
    if (clean === null) return null;
    if (typeof clean !== "string") return clean;
    return normalizeSafeExternalUrl(clean) ?? "__invalid__";
  }, z.string().max(800).nullable().refine((value) => value === null || (value !== "__invalid__" && isSafeExternalUrl(value)), {
    message: "Enter a valid public https:// URL.",
  }));
}

function nullableImageUrlField() {
  return z.preprocess((value) => {
    const clean = emptyToNull(value);
    if (clean === null) return null;
    if (typeof clean !== "string") return clean;
    return normalizeSafeImageUrl(clean) ?? "__invalid__";
  }, z.string().max(800).nullable().refine((value) => value === null || (value !== "__invalid__" && isSafeImageUrl(value)), {
    message: "Enter a valid image URL.",
  }));
}

export const teamSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters.")
  .max(120)
  .regex(TEAM_SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens.");

export const teamMemberBasicSchema = z.object({
  firstName: requiredText(1, 80),
  lastName: requiredText(1, 80),
  displayName: requiredText(1, 120),
  slug: z.preprocess((value) => emptyToNull(value), teamSlugSchema.nullable()).optional(),
  professionalTitleEn: requiredText(2, 160),
  professionalTitleFr: nullableText(160),
  departmentId: z.preprocess(emptyToNull, z.string().max(40).nullable()),
  relationshipType: z.enum(TEAM_RELATIONSHIP_TYPES),
  availabilityStatus: z.enum(TEAM_AVAILABILITY_STATUSES),
  yearsOfExperience: nullableInt(0, 70),
  employmentStartDate: nullableDate(),
  location: nullableText(120),
  country: nullableText(80),
  isFounder: booleanField(),
  isFeatured: booleanField(),
  sortOrder: orderField(),
  profileImageUrl: nullableImageUrlField(),
  profileImagePublicId: nullableText(300),
  profileImageAlt: nullableText(200),
  coverImageUrl: nullableImageUrlField(),
  coverImagePublicId: nullableText(300),
  coverImageAlt: nullableText(200),
});

export const teamMemberBioSchema = z.object({
  shortBioEn: requiredText(20, 700),
  shortBioFr: nullableText(700),
  biographyEn: nullableText(12000),
  biographyFr: nullableText(12000),
  philosophyEn: nullableText(5000),
  philosophyFr: nullableText(5000),
});

export const teamMemberSeoSchema = z.object({
  seoTitleEn: nullableText(80),
  seoTitleFr: nullableText(80),
  seoDescriptionEn: nullableText(200),
  seoDescriptionFr: nullableText(200),
});

export const teamDepartmentSchema = z.object({
  nameEn: requiredText(2, 100),
  nameFr: requiredText(2, 100),
  slug: teamSlugSchema,
  descriptionEn: nullableText(800),
  descriptionFr: nullableText(800),
  icon: z.preprocess(emptyToNull, z.enum(TEAM_DEPARTMENT_ICONS).nullable()),
  sortOrder: orderField(),
  isActive: booleanField(),
});

export const teamSkillSchema = z.object({
  name: requiredText(1, 80),
  slug: z.preprocess((value) => emptyToNull(value), teamSlugSchema.nullable()).optional(),
  category: nullableText(80),
  description: nullableText(500),
});

export const teamMemberSkillSchema = z.object({
  teamMemberId: requiredText(1, 40),
  skillId: requiredText(1, 40),
  isFeatured: booleanField(),
  sortOrder: orderField(),
  proficiencyLevel: nullableText(40),
});

export const teamMemberSkillUpdateSchema = z.object({
  teamMemberId: requiredText(1, 40),
  skillId: requiredText(1, 40),
  isFeatured: booleanField(),
  sortOrder: orderField(),
  proficiencyLevel: nullableText(40),
});

export const teamExperienceSchema = z
  .object({
    teamMemberId: requiredText(1, 40),
    organization: requiredText(1, 160),
    positionEn: requiredText(1, 160),
    positionFr: nullableText(160),
    descriptionEn: nullableText(4000),
    descriptionFr: nullableText(4000),
    location: nullableText(120),
    startDate: requiredDate(),
    endDate: nullableDate(),
    isCurrent: booleanField(),
    sortOrder: orderField(),
  })
  .superRefine((value, ctx) => {
    if (!value.isCurrent && value.endDate && value.endDate.getTime() < value.startDate.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be on or after the start date.",
      });
    }
  });

export const teamEducationSchema = z
  .object({
    teamMemberId: requiredText(1, 40),
    institution: requiredText(1, 160),
    qualificationEn: requiredText(1, 160),
    qualificationFr: nullableText(160),
    fieldOfStudy: nullableText(120),
    descriptionEn: nullableText(3000),
    descriptionFr: nullableText(3000),
    startDate: nullableDate(),
    endDate: nullableDate(),
    credentialUrl: nullableUrlField(),
    sortOrder: orderField(),
  })
  .superRefine((value, ctx) => {
    if (value.startDate && value.endDate && value.endDate.getTime() < value.startDate.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be on or after the start date.",
      });
    }
  });

export const teamCertificationSchema = z
  .object({
    teamMemberId: requiredText(1, 40),
    name: requiredText(1, 160),
    issuingOrganization: requiredText(1, 160),
    issueDate: nullableDate(),
    expiryDate: nullableDate(),
    credentialId: nullableText(120),
    credentialUrl: nullableUrlField(),
    description: nullableText(3000),
    sortOrder: orderField(),
  })
  .superRefine((value, ctx) => {
    if (value.issueDate && value.expiryDate && value.expiryDate.getTime() < value.issueDate.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["expiryDate"],
        message: "Expiry date must be on or after the issue date.",
      });
    }
  });

export const teamGalleryImageSchema = z.object({
  url: z.string().max(800).refine(isSafeImageUrl, "Enter a valid image URL."),
  publicId: nullableText(300),
  alt: nullableText(200),
});

export const teamGalleryImagesSchema = z.array(teamGalleryImageSchema).max(12);

const technologyListSchema = z.preprocess((value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value !== "string") return [];
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}, z.array(z.string().min(1).max(60)).max(30));

export const teamPortfolioSchema = z.object({
  teamMemberId: requiredText(1, 40),
  titleEn: requiredText(1, 140),
  titleFr: nullableText(140),
  slug: z.preprocess((value) => emptyToNull(value), teamSlugSchema.nullable()).optional(),
  descriptionEn: requiredText(10, 5000),
  descriptionFr: nullableText(5000),
  roleEn: nullableText(160),
  roleFr: nullableText(160),
  projectUrl: nullableUrlField(),
  repositoryUrl: nullableUrlField(),
  coverImageUrl: nullableImageUrlField(),
  coverImagePublicId: nullableText(300),
  coverImageAlt: nullableText(200),
  galleryImages: z.preprocess((value) => {
    if (value === null || value === undefined || value === "") return [];
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        return "__invalid__";
      }
    }
    return value;
  }, z.union([z.array(teamGalleryImageSchema).max(12), z.literal("__invalid__")]).refine((value) => value !== "__invalid__", "Gallery data is invalid.")),
  technologies: technologyListSchema,
  completionDate: nullableDate(),
  isFeatured: booleanField(),
  isPublished: booleanField(),
  sortOrder: orderField(),
  caseStudyIds: z.preprocess((value) => {
    if (Array.isArray(value)) return value.map(String).filter(Boolean);
    if (typeof value === "string") return value.split(",").map((item) => item.trim()).filter(Boolean);
    return [];
  }, z.array(z.string().min(1).max(40)).max(12)),
});

export const teamSocialLinkSchema = z.object({
  teamMemberId: requiredText(1, 40),
  platform: z.enum(TEAM_SOCIAL_PLATFORMS),
  label: nullableText(80),
  url: z
    .string()
    .trim()
    .max(500)
    .refine(isSafeExternalUrl, "Enter a valid public https:// URL."),
  sortOrder: orderField(),
});

export const teamReorderSchema = z.object({
  ids: z.array(z.string().min(1).max(40)).min(1).max(500),
});

export const teamDeleteSchema = z.object({
  id: requiredText(1, 40),
});

export const teamDepartmentDeleteSchema = z.object({
  id: requiredText(1, 40),
  reassignTo: z.preprocess(emptyToNull, z.string().max(40).nullable()),
});

export const teamPublicationSchema = z.enum(TEAM_PUBLICATION_STATUSES);

export type TeamMemberBasicInput = z.infer<typeof teamMemberBasicSchema>;
export type TeamMemberBioInput = z.infer<typeof teamMemberBioSchema>;
export type TeamMemberSeoInput = z.infer<typeof teamMemberSeoSchema>;
export type TeamDepartmentInput = z.infer<typeof teamDepartmentSchema>;
export type TeamSkillInput = z.infer<typeof teamSkillSchema>;
export type TeamExperienceInput = z.infer<typeof teamExperienceSchema>;
export type TeamEducationInput = z.infer<typeof teamEducationSchema>;
export type TeamCertificationInput = z.infer<typeof teamCertificationSchema>;
export type TeamPortfolioInput = z.infer<typeof teamPortfolioSchema>;
export type TeamSocialLinkInput = z.infer<typeof teamSocialLinkSchema>;
export type TeamGalleryImage = z.infer<typeof teamGalleryImageSchema>;

/** Parse a form payload and return a safe, typed result or a readable error. */
export function parseTeamForm<T extends z.ZodType>(
  schema: T,
  input: unknown,
): { ok: true; data: z.infer<T> } | { ok: false; message: string } {
  const parsed = schema.safeParse(input);
  if (parsed.success) return { ok: true, data: parsed.data };
  const first = parsed.error.issues[0];
  const path = first?.path?.length ? `${first.path.join(".")}: ` : "";
  return { ok: false, message: `${path}${first?.message || "Invalid data."}` };
}

export function formDataToObject(formData: FormData): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string") continue;
    const existing = result[key];
    if (existing === undefined) {
      result[key] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      result[key] = [existing, value];
    }
  }
  return result;
}
