import "server-only";

import { unstable_cache } from "next/cache";
import type { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import { TEAM_PUBLIC_REVALIDATE_SECONDS } from "./constants";

export const TEAM_CACHE_TAG = "team";

/** Single source of truth for public visibility. Fails closed. */
export const PUBLIC_TEAM_MEMBER_WHERE = {
  status: "PUBLISHED",
  isPublished: true,
  archivedAt: null,
} satisfies Prisma.TeamMemberWhereInput;

export const publicTeamCardSelect = {
  id: true,
  slug: true,
  displayName: true,
  professionalTitleEn: true,
  professionalTitleFr: true,
  shortBioEn: true,
  shortBioFr: true,
  profileImageUrl: true,
  profileImageAlt: true,
  isFeatured: true,
  isFounder: true,
  availabilityStatus: true,
  sortOrder: true,
  department: {
    select: { nameEn: true, nameFr: true, slug: true, isActive: true },
  },
  skills: {
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
    take: 3,
    select: {
      isFeatured: true,
      proficiencyLevel: true,
      skill: { select: { name: true, slug: true, category: true } },
    },
  },
} satisfies Prisma.TeamMemberSelect;

export const publicTeamProfileSelect = {
  ...publicTeamCardSelect,
  coverImageUrl: true,
  coverImageAlt: true,
  location: true,
  country: true,
  yearsOfExperience: true,
  biographyEn: true,
  biographyFr: true,
  philosophyEn: true,
  philosophyFr: true,
  seoTitleEn: true,
  seoTitleFr: true,
  seoDescriptionEn: true,
  seoDescriptionFr: true,
  department: {
    select: { nameEn: true, nameFr: true, slug: true, isActive: true },
  },
  skills: {
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
    select: {
      isFeatured: true,
      proficiencyLevel: true,
      skill: { select: { name: true, slug: true, category: true } },
    },
  },
  experiences: {
    orderBy: [{ sortOrder: "asc" }, { startDate: "desc" }],
    select: {
      id: true,
      organization: true,
      positionEn: true,
      positionFr: true,
      descriptionEn: true,
      descriptionFr: true,
      location: true,
      startDate: true,
      endDate: true,
      isCurrent: true,
    },
  },
  educations: {
    orderBy: [{ sortOrder: "asc" }, { endDate: "desc" }],
    select: {
      id: true,
      institution: true,
      qualificationEn: true,
      qualificationFr: true,
      fieldOfStudy: true,
      descriptionEn: true,
      descriptionFr: true,
      startDate: true,
      endDate: true,
      credentialUrl: true,
    },
  },
  certifications: {
    orderBy: [{ sortOrder: "asc" }, { issueDate: "desc" }],
    select: {
      id: true,
      name: true,
      issuingOrganization: true,
      issueDate: true,
      expiryDate: true,
      credentialId: true,
      credentialUrl: true,
      description: true,
    },
  },
  portfolioItems: {
    where: { isPublished: true },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      slug: true,
      titleEn: true,
      titleFr: true,
      descriptionEn: true,
      descriptionFr: true,
      roleEn: true,
      roleFr: true,
      projectUrl: true,
      repositoryUrl: true,
      coverImageUrl: true,
      coverImageAlt: true,
      galleryImages: true,
      technologies: true,
      completionDate: true,
      isFeatured: true,
      caseStudies: {
        select: {
          caseStudy: { select: { slug: true, title: true, published: true } },
        },
      },
    },
  },
  socialLinks: {
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, platform: true, label: true, url: true },
  },
} satisfies Prisma.TeamMemberSelect;

export const publicTeamDepartmentSelect = {
  id: true,
  nameEn: true,
  nameFr: true,
  slug: true,
  descriptionEn: true,
  descriptionFr: true,
  icon: true,
  sortOrder: true,
} satisfies Prisma.TeamDepartmentSelect;

function isTeamSchemaUnavailable(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { code?: string; message?: string };
  return candidate.code === "P2021" || /TeamMember|TeamDepartment|TeamSkill/.test(candidate.message || "");
}

function logTeamQueryFailure(scope: string, error: unknown) {
  console.error(`[team] ${scope}_failed`, {
    message: error instanceof Error ? error.message : String(error),
  });
}

async function queryTeamDirectory() {
  const prisma = getPrisma();
  if (!prisma) return { departments: [], members: [] };

  const [departments, members] = await Promise.all([
    prisma.teamDepartment.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
      select: publicTeamDepartmentSelect,
    }),
    prisma.teamMember.findMany({
      where: PUBLIC_TEAM_MEMBER_WHERE,
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { displayName: "asc" }],
      take: 200,
      select: publicTeamCardSelect,
    }),
  ]);

  return { departments, members };
}

const cachedTeamDirectory = unstable_cache(
  async () => {
    try {
      return await queryTeamDirectory();
    } catch (error) {
      if (isTeamSchemaUnavailable(error)) return { departments: [], members: [] };
      logTeamQueryFailure("directory", error);
      return { departments: [], members: [] };
    }
  },
  ["team-public-directory"],
  { revalidate: TEAM_PUBLIC_REVALIDATE_SECONDS, tags: [TEAM_CACHE_TAG] },
);

export type TeamDirectoryData = Awaited<ReturnType<typeof queryTeamDirectory>>;

export async function getPublicTeamDirectory(): Promise<TeamDirectoryData> {
  return cachedTeamDirectory();
}

export type PublicTeamGalleryImageRow = { url: string; alt: string };

/**
 * `galleryImages` is stored as JSON that includes the Cloudinary publicId for
 * admin cleanup. Public queries must never expose storage identifiers, so keep
 * only the display fields at the query boundary. URL safety is still enforced
 * again by the localization mapper.
 */
export function stripGalleryImagePublicIds(raw: Prisma.JsonValue): PublicTeamGalleryImageRow[] {
  if (!Array.isArray(raw)) return [];
  const images: PublicTeamGalleryImageRow[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const record = entry as Record<string, unknown>;
    if (typeof record.url !== "string") continue;
    images.push({
      url: record.url,
      alt: typeof record.alt === "string" ? record.alt : "",
    });
  }
  return images;
}

async function queryTeamMemberProfile(slug: string) {
  const prisma = getPrisma();
  if (!prisma) return null;

  const member = await prisma.teamMember.findFirst({
    where: { slug, ...PUBLIC_TEAM_MEMBER_WHERE },
    select: {
      ...publicTeamProfileSelect,
      departmentId: true,
      skills: {
        orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
        select: {
          isFeatured: true,
          proficiencyLevel: true,
          skillId: true,
          skill: { select: { name: true, slug: true, category: true } },
        },
      },
    },
  });
  if (!member) return null;

  const sanitizedMember = {
    ...member,
    portfolioItems: member.portfolioItems.map((item) => ({
      ...item,
      galleryImages: stripGalleryImagePublicIds(item.galleryImages),
    })),
  };

  const skillIds = sanitizedMember.skills.map((entry) => entry.skillId);
  const relatedWhere: Prisma.TeamMemberWhereInput[] = [];
  if (sanitizedMember.departmentId) relatedWhere.push({ departmentId: sanitizedMember.departmentId });
  if (skillIds.length) relatedWhere.push({ skills: { some: { skillId: { in: skillIds } } } });

  const related = await prisma.teamMember.findMany({
    where: {
      ...PUBLIC_TEAM_MEMBER_WHERE,
      slug: { not: sanitizedMember.slug },
      ...(relatedWhere.length ? { OR: relatedWhere } : {}),
    },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { displayName: "asc" }],
    take: 3,
    select: publicTeamCardSelect,
  });

  return { member: sanitizedMember, related };
}

const cachedTeamMemberProfile = unstable_cache(
  async (slug: string) => {
    try {
      return await queryTeamMemberProfile(slug);
    } catch (error) {
      if (isTeamSchemaUnavailable(error)) return null;
      logTeamQueryFailure("profile", error);
      return null;
    }
  },
  ["team-public-member"],
  { revalidate: TEAM_PUBLIC_REVALIDATE_SECONDS, tags: [TEAM_CACHE_TAG] },
);

export type TeamMemberProfileData = NonNullable<Awaited<ReturnType<typeof queryTeamMemberProfile>>>;

export async function getPublicTeamMemberProfile(slug: string): Promise<TeamMemberProfileData | null> {
  if (!slug || slug.length > 140) return null;
  return cachedTeamMemberProfile(slug);
}

const cachedSitemapMembers = unstable_cache(
  async () => {
    const prisma = getPrisma();
    if (!prisma) return [];
    try {
      return await prisma.teamMember.findMany({
        where: PUBLIC_TEAM_MEMBER_WHERE,
        orderBy: [{ sortOrder: "asc" }, { displayName: "asc" }],
        select: { slug: true, updatedAt: true, publishedAt: true },
      });
    } catch (error) {
      if (isTeamSchemaUnavailable(error)) return [];
      logTeamQueryFailure("sitemap", error);
      return [];
    }
  },
  ["team-public-sitemap"],
  { revalidate: TEAM_PUBLIC_REVALIDATE_SECONDS, tags: [TEAM_CACHE_TAG] },
);

export async function getPublishedTeamMembersForSitemap() {
  return cachedSitemapMembers();
}

/**
 * Resolve the professional referenced by the start-project attribution query
 * string. Only published profiles are accepted so an unpublished slug can never
 * leak a name or identity into a public form.
 */
export async function resolvePublishedTeamMemberForInquiry(slug: string) {
  if (!slug || slug.length > 140) return null;
  const prisma = getPrisma();
  if (!prisma) return null;
  try {
    return await prisma.teamMember.findFirst({
      where: { slug, ...PUBLIC_TEAM_MEMBER_WHERE },
      select: {
        id: true,
        slug: true,
        displayName: true,
        professionalTitleEn: true,
        professionalTitleFr: true,
      },
    });
  } catch (error) {
    logTeamQueryFailure("inquiry_resolve", error);
    return null;
  }
}

/**
 * Verify an attribution id submitted from the inquiry form. Any existing
 * professional is accepted so an inquiry submitted moments before an admin
 * unpublishes a profile is still attributed instead of being dropped.
 */
export async function resolveTeamMemberForInquiryById(id: string) {
  if (!id || id.length > 40) return null;
  const prisma = getPrisma();
  if (!prisma) return null;
  try {
    return await prisma.teamMember.findUnique({
      where: { id },
      select: { id: true, displayName: true, slug: true },
    });
  } catch (error) {
    logTeamQueryFailure("inquiry_resolve_id", error);
    return null;
  }
}
