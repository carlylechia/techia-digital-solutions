import "server-only";

import type { Prisma, PrismaClient } from "@prisma/client";
import { revalidatePath, revalidateTag } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/admin/session";
import {
  assertTeamPermission,
  canHardDeleteTeam,
  getTeamPublishReadiness,
  TeamAuthorizationError,
  TeamOperationError,
  type TeamActor,
} from "./authorization";
import { slugifyTeamValue } from "./constants";
import { TEAM_CACHE_TAG } from "./queries";
import {
  parseTeamForm,
  teamCertificationSchema,
  teamDeleteSchema,
  teamDepartmentDeleteSchema,
  teamDepartmentSchema,
  teamEducationSchema,
  teamExperienceSchema,
  teamMemberBasicSchema,
  teamMemberBioSchema,
  teamMemberSeoSchema,
  teamMemberSkillSchema,
  teamMemberSkillUpdateSchema,
  teamPortfolioSchema,
  teamReorderSchema,
  teamSkillSchema,
  teamSocialLinkSchema,
} from "./validation";

export type TeamMutationResult = {
  ok: boolean;
  message: string;
  data?: { id?: string; slug?: string };
};

function requirePrisma(): PrismaClient {
  const prisma = getPrisma();
  if (!prisma) throw new Error("Database unavailable");
  return prisma;
}

function friendlyTeamError(error: unknown, fallback: string) {
  if (error instanceof TeamAuthorizationError || error instanceof TeamOperationError) {
    return error.message;
  }
  const code = (error as { code?: string } | null)?.code;
  if (code === "P2002") {
    return "A record with this slug already exists. Choose a different slug.";
  }
  if (code === "P2025") {
    return "This record was changed or removed elsewhere. Refresh the page and try again.";
  }
  const message = error instanceof Error ? error.message : "";
  if (message === "Database unavailable") {
    return "The database is unavailable right now. Try again shortly.";
  }
  return fallback;
}

function revalidateTeamAdmin() {
  revalidatePath("/[locale]/admin/team", "page");
  revalidatePath("/[locale]/admin/team/[id]", "page");
  revalidatePath("/[locale]/admin/team/departments", "page");
  revalidatePath("/[locale]/admin/team/skills", "page");
}

function invalidateTeam(slugs: Array<string | null | undefined> = []) {
  revalidateTag(TEAM_CACHE_TAG, "max");
  revalidatePath("/[locale]/team", "page");
  revalidatePath("/[locale]/team/[slug]", "page");
  revalidatePath("/en/team", "page");
  revalidatePath("/fr/team", "page");
  revalidatePath("/sitemap.xml", "page");
  for (const slug of new Set(slugs.filter((value): value is string => Boolean(value)))) {
    revalidatePath(`/en/team/${slug}`, "page");
    revalidatePath(`/fr/team/${slug}`, "page");
  }
  revalidateTeamAdmin();
}

function readString(input: Record<string, unknown>, key: string) {
  const value = input[key];
  return typeof value === "string" ? value.trim() : "";
}

async function assertDepartmentExists(prisma: PrismaClient, departmentId: string) {
  const department = await prisma.teamDepartment.findUnique({
    where: { id: departmentId },
    select: { id: true },
  });
  if (!department) throw new TeamOperationError("Select an existing department.");
}

async function assertMemberExists(prisma: PrismaClient, id: string) {
  const member = await prisma.teamMember.findUnique({
    where: { id },
    select: { id: true, slug: true, displayName: true, status: true, isPublished: true, archivedAt: true, publishedAt: true },
  });
  if (!member) throw new TeamOperationError("This professional profile no longer exists. Refresh the page and try again.");
  return member;
}

async function memberSlug(prisma: PrismaClient, id: string) {
  const member = await prisma.teamMember.findUnique({ where: { id }, select: { slug: true } });
  if (!member) throw new TeamOperationError("This professional profile no longer exists. Refresh the page and try again.");
  return member.slug;
}

async function cleanupCloudinary(publicIds: Array<string | null | undefined>) {
  const ids = [...new Set(publicIds.filter((id): id is string => typeof id === "string" && id.startsWith("techia/team/")))];
  if (!ids.length) return;
  try {
    const { deleteFromCloudinary } = await import("@/lib/cloudinary");
    await Promise.all(ids.map((publicId) => deleteFromCloudinary(publicId).catch(() => undefined)));
  } catch {
    // Media cleanup is best-effort; the database change has already succeeded.
  }
}

function galleryPublicIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const ids: string[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const publicId = (entry as { publicId?: unknown }).publicId;
    if (typeof publicId === "string" && publicId) ids.push(publicId);
  }
  return ids;
}

function generatedSlug(raw: string, fallback: string) {
  const explicit = raw.trim();
  return explicit || slugifyTeamValue(fallback);
}

// ─── Members: core fields ────────────────────────────────────────────────────

export async function createTeamMember(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const displayName = readString(input, "displayName");
    const fallbackName = `${readString(input, "firstName")} ${readString(input, "lastName")}`.trim();
    const slug = generatedSlug(readString(input, "slug"), displayName || fallbackName);
    const parsed = parseTeamForm(teamMemberBasicSchema, { ...input, slug });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    if (!data.slug) return { ok: false, message: "A valid slug is required." };
    if (data.departmentId) await assertDepartmentExists(prisma, data.departmentId);

    const created = await prisma.teamMember.create({
      data: {
        slug: data.slug,
        firstName: data.firstName,
        lastName: data.lastName,
        displayName: data.displayName,
        professionalTitleEn: data.professionalTitleEn,
        professionalTitleFr: data.professionalTitleFr,
        shortBioEn: "",
        departmentId: data.departmentId,
        relationshipType: data.relationshipType,
        availabilityStatus: data.availabilityStatus,
        yearsOfExperience: data.yearsOfExperience,
        employmentStartDate: data.employmentStartDate,
        location: data.location,
        country: data.country,
        isFounder: data.isFounder,
        isFeatured: data.isFeatured,
        sortOrder: data.sortOrder,
        profileImageUrl: data.profileImageUrl,
        profileImagePublicId: data.profileImagePublicId,
        profileImageAlt: data.profileImageAlt,
        coverImageUrl: data.coverImageUrl,
        coverImagePublicId: data.coverImagePublicId,
        coverImageAlt: data.coverImageAlt,
        status: "DRAFT",
        isPublished: false,
        archivedAt: null,
      },
      select: { id: true, slug: true, displayName: true },
    });

    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_created",
      entityType: "TeamMember",
      entityId: created.id,
      metadata: { slug: created.slug, displayName: created.displayName },
    });
    invalidateTeam([created.slug]);
    return {
      ok: true,
      message: `Draft profile created for ${created.displayName}. Complete the biography before publishing.`,
      data: { id: created.id, slug: created.slug },
    };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not create the profile. Review the form and try again.") };
  }
}

export async function updateTeamMemberBasic(
  actor: TeamActor | null,
  id: string,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const memberId = id.trim() || readString(input, "id");
    if (!memberId) throw new TeamOperationError("This form is missing its profile id.");
    const existing = await prisma.teamMember.findUnique({
      where: { id: memberId },
      select: {
        id: true,
        slug: true,
        profileImagePublicId: true,
        coverImagePublicId: true,
      },
    });
    if (!existing) throw new TeamOperationError("This professional profile no longer exists. Refresh the page and try again.");

    const rawSlug = readString(input, "slug");
    const displayName = readString(input, "displayName");
    const fallbackName = `${readString(input, "firstName")} ${readString(input, "lastName")}`.trim();
    const slug = rawSlug || existing.slug || slugifyTeamValue(displayName || fallbackName);
    const parsed = parseTeamForm(teamMemberBasicSchema, { ...input, slug });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    if (!data.slug) return { ok: false, message: "A valid slug is required." };
    if (data.departmentId) await assertDepartmentExists(prisma, data.departmentId);

    await prisma.teamMember.update({
      where: { id: memberId },
      data: {
        slug: data.slug,
        firstName: data.firstName,
        lastName: data.lastName,
        displayName: data.displayName,
        professionalTitleEn: data.professionalTitleEn,
        professionalTitleFr: data.professionalTitleFr,
        departmentId: data.departmentId,
        relationshipType: data.relationshipType,
        availabilityStatus: data.availabilityStatus,
        yearsOfExperience: data.yearsOfExperience,
        employmentStartDate: data.employmentStartDate,
        location: data.location,
        country: data.country,
        isFounder: data.isFounder,
        isFeatured: data.isFeatured,
        sortOrder: data.sortOrder,
        profileImageUrl: data.profileImageUrl,
        profileImagePublicId: data.profileImagePublicId,
        profileImageAlt: data.profileImageAlt,
        coverImageUrl: data.coverImageUrl,
        coverImagePublicId: data.coverImagePublicId,
        coverImageAlt: data.coverImageAlt,
      },
    });

    await cleanupCloudinary([
      existing.profileImagePublicId !== data.profileImagePublicId
        ? existing.profileImagePublicId
        : null,
      existing.coverImagePublicId !== data.coverImagePublicId ? existing.coverImagePublicId : null,
    ]);

    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_updated",
      entityType: "TeamMember",
      entityId: memberId,
      metadata: { section: "basic", slug: data.slug, previousSlug: existing.slug },
    });
    invalidateTeam([existing.slug, data.slug]);
    return { ok: true, message: "Profile details saved.", data: { id: memberId, slug: data.slug } };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not save the profile. Review the form and try again.") };
  }
}

export async function updateTeamMemberBio(
  actor: TeamActor | null,
  id: string,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const memberId = id.trim() || readString(input, "id");
    if (!memberId) throw new TeamOperationError("This form is missing its profile id.");
    const member = await assertMemberExists(prisma, memberId);
    const parsed = parseTeamForm(teamMemberBioSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;

    await prisma.teamMember.update({
      where: { id: memberId },
      data: {
        shortBioEn: data.shortBioEn,
        shortBioFr: data.shortBioFr,
        biographyEn: data.biographyEn,
        biographyFr: data.biographyFr,
        philosophyEn: data.philosophyEn,
        philosophyFr: data.philosophyFr,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_updated",
      entityType: "TeamMember",
      entityId: memberId,
      metadata: { section: "bio" },
    });
    invalidateTeam([member.slug]);
    return { ok: true, message: "Biography saved.", data: { id: memberId, slug: member.slug } };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not save the biography. Review the form and try again.") };
  }
}

export async function updateTeamMemberSeo(
  actor: TeamActor | null,
  id: string,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const memberId = id.trim() || readString(input, "id");
    if (!memberId) throw new TeamOperationError("This form is missing its profile id.");
    const member = await assertMemberExists(prisma, memberId);
    const parsed = parseTeamForm(teamMemberSeoSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;

    await prisma.teamMember.update({
      where: { id: memberId },
      data: {
        seoTitleEn: data.seoTitleEn,
        seoTitleFr: data.seoTitleFr,
        seoDescriptionEn: data.seoDescriptionEn,
        seoDescriptionFr: data.seoDescriptionFr,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_updated",
      entityType: "TeamMember",
      entityId: memberId,
      metadata: { section: "seo" },
    });
    invalidateTeam([member.slug]);
    return { ok: true, message: "SEO settings saved.", data: { id: memberId, slug: member.slug } };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not save the SEO settings. Review the form and try again.") };
  }
}

// ─── Members: publication workflow ──────────────────────────────────────────

export async function publishTeamMember(actor: TeamActor | null, id: string): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.publish");
    const prisma = requirePrisma();
    const member = await prisma.teamMember.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        displayName: true,
        firstName: true,
        lastName: true,
        professionalTitleEn: true,
        shortBioEn: true,
        archivedAt: true,
        publishedAt: true,
      },
    });
    if (!member) throw new TeamOperationError("This professional profile no longer exists. Refresh the page and try again.");
    const readiness = getTeamPublishReadiness(member);
    if (!readiness.ready) {
      throw new TeamOperationError(`This profile is not ready to publish: ${readiness.issues.join(" ")}`);
    }

    await prisma.teamMember.update({
      where: { id },
      data: {
        status: "PUBLISHED",
        isPublished: true,
        archivedAt: null,
        publishedAt: member.publishedAt ?? new Date(),
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_published",
      entityType: "TeamMember",
      entityId: id,
      metadata: { slug: member.slug },
    });
    invalidateTeam([member.slug]);
    return { ok: true, message: `${member.displayName} is now published in the public directory.` };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not publish the profile.") };
  }
}

export async function unpublishTeamMember(actor: TeamActor | null, id: string): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.publish");
    const prisma = requirePrisma();
    const member = await prisma.teamMember.findUnique({
      where: { id },
      select: { id: true, slug: true, displayName: true, status: true },
    });
    if (!member) throw new TeamOperationError("This professional profile no longer exists. Refresh the page and try again.");
    if (member.status === "ARCHIVED") {
      throw new TeamOperationError("Restore the archived profile before changing its publication status.");
    }

    await prisma.teamMember.update({
      where: { id },
      data: { status: "DRAFT", isPublished: false, archivedAt: null },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_unpublished",
      entityType: "TeamMember",
      entityId: id,
      metadata: { slug: member.slug },
    });
    invalidateTeam([member.slug]);
    return { ok: true, message: `${member.displayName} was moved back to draft and is no longer public.` };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not unpublish the profile.") };
  }
}

export async function archiveTeamMember(actor: TeamActor | null, id: string): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.publish");
    const prisma = requirePrisma();
    const member = await prisma.teamMember.findUnique({
      where: { id },
      select: { id: true, slug: true, displayName: true, archivedAt: true },
    });
    if (!member) throw new TeamOperationError("This professional profile no longer exists. Refresh the page and try again.");

    await prisma.teamMember.update({
      where: { id },
      data: {
        status: "ARCHIVED",
        isPublished: false,
        archivedAt: member.archivedAt ?? new Date(),
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_archived",
      entityType: "TeamMember",
      entityId: id,
      metadata: { slug: member.slug },
    });
    invalidateTeam([member.slug]);
    return {
      ok: true,
      message: `${member.displayName} was archived. Related experience, portfolio items and inquiries are preserved.`,
    };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not archive the profile.") };
  }
}

export async function restoreTeamMember(actor: TeamActor | null, id: string): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.publish");
    const prisma = requirePrisma();
    const member = await prisma.teamMember.findUnique({
      where: { id },
      select: { id: true, slug: true, displayName: true },
    });
    if (!member) throw new TeamOperationError("This professional profile no longer exists. Refresh the page and try again.");

    await prisma.teamMember.update({
      where: { id },
      data: { status: "DRAFT", isPublished: false, archivedAt: null },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_restored",
      entityType: "TeamMember",
      entityId: id,
      metadata: { slug: member.slug },
    });
    invalidateTeam([member.slug]);
    return { ok: true, message: `${member.displayName} was restored as a draft. Review and publish when ready.` };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not restore the profile.") };
  }
}

export async function deleteTeamMember(
  actor: TeamActor | null,
  id: string,
  input: Record<string, unknown> = {},
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.publish");
    if (!canHardDeleteTeam(allowed)) {
      throw new TeamAuthorizationError("Only a super administrator can permanently delete a professional profile.");
    }
    const prisma = requirePrisma();
    const confirmSlug = readString(input, "confirmSlug");
    const member = await prisma.teamMember.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        displayName: true,
        status: true,
        archivedAt: true,
        profileImagePublicId: true,
        coverImagePublicId: true,
        portfolioItems: { select: { coverImagePublicId: true, galleryImages: true } },
      },
    });
    if (!member) throw new TeamOperationError("This professional profile no longer exists. Refresh the page and try again.");
    if (member.status !== "ARCHIVED" || !member.archivedAt) {
      throw new TeamOperationError("Archive this profile before permanently deleting it. Archiving preserves related records.");
    }
    if (confirmSlug !== member.slug) {
      throw new TeamOperationError("Type the exact profile slug to confirm permanent deletion.");
    }

    await prisma.teamMember.delete({ where: { id } });
    await cleanupCloudinary([
      member.profileImagePublicId,
      member.coverImagePublicId,
      ...member.portfolioItems.flatMap((item) => [item.coverImagePublicId, ...galleryPublicIds(item.galleryImages)]),
    ]);
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_deleted",
      entityType: "TeamMember",
      entityId: id,
      metadata: { slug: member.slug, displayName: member.displayName },
    });
    invalidateTeam([member.slug]);
    return { ok: true, message: `${member.displayName} was permanently deleted.` };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not delete the profile.") };
  }
}

export async function reorderTeamMembers(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamReorderSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const ids = parsed.data.ids;
    const found = await prisma.teamMember.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    if (found.length !== new Set(ids).size) {
      throw new TeamOperationError("One or more profiles no longer exist. Refresh and try again.");
    }
    await prisma.$transaction(
      ids.map((memberId, index) =>
        prisma.teamMember.update({ where: { id: memberId }, data: { sortOrder: index } }),
      ),
    );
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.members_reordered",
      entityType: "TeamMember",
      metadata: { count: ids.length },
    });
    invalidateTeam();
    return { ok: true, message: "Profile order saved." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not reorder the profiles.") };
  }
}

// ─── Departments ─────────────────────────────────────────────────────────────

export async function createTeamDepartment(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const slug = generatedSlug(readString(input, "slug"), readString(input, "nameEn"));
    const parsed = parseTeamForm(teamDepartmentSchema, { ...input, slug });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    const created = await prisma.teamDepartment.create({
      data: {
        nameEn: data.nameEn,
        nameFr: data.nameFr,
        slug: data.slug,
        descriptionEn: data.descriptionEn,
        descriptionFr: data.descriptionFr,
        icon: data.icon,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      },
      select: { id: true, slug: true },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.department_created",
      entityType: "TeamDepartment",
      entityId: created.id,
      metadata: { slug: created.slug },
    });
    invalidateTeam();
    return { ok: true, message: `Department “${data.nameEn}” created.`, data: { id: created.id, slug: created.slug } };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not create the department. Review the form and try again.") };
  }
}

export async function updateTeamDepartment(
  actor: TeamActor | null,
  id: string,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const existing = await prisma.teamDepartment.findUnique({ where: { id }, select: { id: true, slug: true } });
    if (!existing) throw new TeamOperationError("This department no longer exists. Refresh the page and try again.");
    const slug = readString(input, "slug") || existing.slug;
    const parsed = parseTeamForm(teamDepartmentSchema, { ...input, slug });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    await prisma.teamDepartment.update({
      where: { id },
      data: {
        nameEn: data.nameEn,
        nameFr: data.nameFr,
        slug: data.slug,
        descriptionEn: data.descriptionEn,
        descriptionFr: data.descriptionFr,
        icon: data.icon,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.department_updated",
      entityType: "TeamDepartment",
      entityId: id,
      metadata: { slug: data.slug },
    });
    invalidateTeam();
    return { ok: true, message: `Department “${data.nameEn}” saved.`, data: { id, slug: data.slug } };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not save the department. Review the form and try again.") };
  }
}

export async function deleteTeamDepartment(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamDepartmentDeleteSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const { id, reassignTo } = parsed.data;
    const department = await prisma.teamDepartment.findUnique({
      where: { id },
      select: { id: true, nameEn: true, _count: { select: { members: true } } },
    });
    if (!department) throw new TeamOperationError("This department no longer exists. Refresh the page and try again.");
    if (reassignTo === id) throw new TeamOperationError("Choose a different department to reassign members to.");

    let reassigned = 0;
    if (department._count.members > 0) {
      if (!reassignTo) {
        throw new TeamOperationError(
          `This department still has ${department._count.members} profile(s). Choose another department to reassign them to before deleting.`,
        );
      }
      const target = await prisma.teamDepartment.findUnique({ where: { id: reassignTo }, select: { id: true } });
      if (!target) throw new TeamOperationError("The department selected for reassignment no longer exists.");
      reassigned = department._count.members;
      await prisma.$transaction([
        prisma.teamMember.updateMany({ where: { departmentId: id }, data: { departmentId: reassignTo } }),
        prisma.teamDepartment.delete({ where: { id } }),
      ]);
    } else {
      await prisma.teamDepartment.delete({ where: { id } });
    }

    await writeAuditLog({
      actorId: allowed.id,
      action: "team.department_deleted",
      entityType: "TeamDepartment",
      entityId: id,
      metadata: { name: department.nameEn, reassigned, reassignTo: reassignTo ?? null },
    });
    invalidateTeam();
    return {
      ok: true,
      message:
        reassigned > 0
          ? `Department “${department.nameEn}” deleted; ${reassigned} profile(s) reassigned.`
          : `Department “${department.nameEn}” deleted.`,
    };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not delete the department.") };
  }
}

// ─── Skills ──────────────────────────────────────────────────────────────────

export async function createTeamSkill(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const slug = generatedSlug(readString(input, "slug"), readString(input, "name"));
    const parsed = parseTeamForm(teamSkillSchema, { ...input, slug });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    if (!data.slug) return { ok: false, message: "A valid skill slug is required." };
    const created = await prisma.teamSkill.create({
      data: {
        name: data.name,
        slug: data.slug,
        category: data.category,
        description: data.description,
      },
      select: { id: true, slug: true },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.skill_created",
      entityType: "TeamSkill",
      entityId: created.id,
      metadata: { slug: created.slug },
    });
    invalidateTeam();
    return { ok: true, message: `Skill “${data.name}” created.`, data: { id: created.id, slug: created.slug } };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not create the skill. Review the form and try again.") };
  }
}

export async function updateTeamSkill(
  actor: TeamActor | null,
  id: string,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const existing = await prisma.teamSkill.findUnique({ where: { id }, select: { id: true, slug: true } });
    if (!existing) throw new TeamOperationError("This skill no longer exists. Refresh the page and try again.");
    const slug = readString(input, "slug") || existing.slug;
    const parsed = parseTeamForm(teamSkillSchema, { ...input, slug });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    if (!data.slug) return { ok: false, message: "A valid skill slug is required." };
    await prisma.teamSkill.update({
      where: { id },
      data: {
        name: data.name,
        slug: data.slug,
        category: data.category,
        description: data.description,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.skill_updated",
      entityType: "TeamSkill",
      entityId: id,
      metadata: { slug: data.slug },
    });
    invalidateTeam();
    return { ok: true, message: `Skill “${data.name}” saved.`, data: { id, slug: data.slug } };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not save the skill. Review the form and try again.") };
  }
}

export async function deleteTeamSkill(actor: TeamActor | null, id: string): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const skill = await prisma.teamSkill.findUnique({
      where: { id },
      select: { id: true, name: true, _count: { select: { members: true } } },
    });
    if (!skill) throw new TeamOperationError("This skill no longer exists. Refresh the page and try again.");
    if (skill._count.members > 0) {
      throw new TeamOperationError(
        `“${skill.name}” is assigned to ${skill._count.members} profile(s). Remove it from those profiles before deleting the skill.`,
      );
    }
    await prisma.teamSkill.delete({ where: { id } });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.skill_deleted",
      entityType: "TeamSkill",
      entityId: id,
      metadata: { name: skill.name },
    });
    invalidateTeam();
    return { ok: true, message: `Skill “${skill.name}” deleted.` };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not delete the skill.") };
  }
}

export async function addTeamMemberSkill(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamMemberSkillSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    const [member, skill, existing] = await Promise.all([
      prisma.teamMember.findUnique({ where: { id: data.teamMemberId }, select: { slug: true } }),
      prisma.teamSkill.findUnique({ where: { id: data.skillId }, select: { name: true } }),
      prisma.teamMemberSkill.findUnique({
        where: { teamMemberId_skillId: { teamMemberId: data.teamMemberId, skillId: data.skillId } },
        select: { skillId: true },
      }),
    ]);
    if (!member) throw new TeamOperationError("This professional profile no longer exists.");
    if (!skill) throw new TeamOperationError("Select an existing skill.");
    if (existing) throw new TeamOperationError("This skill is already assigned to the profile.");

    await prisma.teamMemberSkill.create({
      data: {
        teamMemberId: data.teamMemberId,
        skillId: data.skillId,
        isFeatured: data.isFeatured,
        sortOrder: data.sortOrder,
        proficiencyLevel: data.proficiencyLevel,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_skill_added",
      entityType: "TeamMember",
      entityId: data.teamMemberId,
      metadata: { skillId: data.skillId },
    });
    invalidateTeam([member.slug]);
    return { ok: true, message: `Skill “${skill.name}” added to the profile.` };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not add the skill.") };
  }
}

export async function updateTeamMemberSkill(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamMemberSkillUpdateSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    const member = await memberSlug(prisma, data.teamMemberId);
    const existing = await prisma.teamMemberSkill.findUnique({
      where: { teamMemberId_skillId: { teamMemberId: data.teamMemberId, skillId: data.skillId } },
      select: { skillId: true },
    });
    if (!existing) throw new TeamOperationError("This skill is no longer assigned to the profile.");

    await prisma.teamMemberSkill.update({
      where: { teamMemberId_skillId: { teamMemberId: data.teamMemberId, skillId: data.skillId } },
      data: {
        isFeatured: data.isFeatured,
        sortOrder: data.sortOrder,
        proficiencyLevel: data.proficiencyLevel,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_skill_updated",
      entityType: "TeamMember",
      entityId: data.teamMemberId,
      metadata: { skillId: data.skillId },
    });
    invalidateTeam([member]);
    return { ok: true, message: "Skill settings saved." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not save the skill settings.") };
  }
}

export async function removeTeamMemberSkill(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const teamMemberId = readString(input, "teamMemberId");
    const skillId = readString(input, "skillId");
    if (!teamMemberId || !skillId) throw new TeamOperationError("This form is missing the profile or skill id.");
    const slug = await memberSlug(prisma, teamMemberId);
    const result = await prisma.teamMemberSkill.deleteMany({ where: { teamMemberId, skillId } });
    if (result.count === 0) throw new TeamOperationError("This skill is no longer assigned to the profile.");
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.member_skill_removed",
      entityType: "TeamMember",
      entityId: teamMemberId,
      metadata: { skillId },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Skill removed from the profile." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not remove the skill.") };
  }
}

// ─── Experience ──────────────────────────────────────────────────────────────

export async function createTeamExperience(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamExperienceSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    const slug = await memberSlug(prisma, data.teamMemberId);
    await prisma.teamExperience.create({
      data: {
        teamMemberId: data.teamMemberId,
        organization: data.organization,
        positionEn: data.positionEn,
        positionFr: data.positionFr,
        descriptionEn: data.descriptionEn,
        descriptionFr: data.descriptionFr,
        location: data.location,
        startDate: data.startDate,
        endDate: data.isCurrent ? null : data.endDate,
        isCurrent: data.isCurrent,
        sortOrder: data.sortOrder,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.experience_created",
      entityType: "TeamExperience",
      entityId: data.teamMemberId,
      metadata: { organization: data.organization },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Experience entry added." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not add the experience entry.") };
  }
}

export async function updateTeamExperience(
  actor: TeamActor | null,
  id: string,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamExperienceSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    const existing = await prisma.teamExperience.findFirst({
      where: { id, teamMemberId: data.teamMemberId },
      select: { id: true },
    });
    if (!existing) throw new TeamOperationError("This experience entry no longer exists on the profile.");
    const slug = await memberSlug(prisma, data.teamMemberId);
    await prisma.teamExperience.update({
      where: { id },
      data: {
        organization: data.organization,
        positionEn: data.positionEn,
        positionFr: data.positionFr,
        descriptionEn: data.descriptionEn,
        descriptionFr: data.descriptionFr,
        location: data.location,
        startDate: data.startDate,
        endDate: data.isCurrent ? null : data.endDate,
        isCurrent: data.isCurrent,
        sortOrder: data.sortOrder,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.experience_updated",
      entityType: "TeamExperience",
      entityId: id,
      metadata: { teamMemberId: data.teamMemberId },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Experience entry saved." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not save the experience entry.") };
  }
}

export async function deleteTeamExperience(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamDeleteSchema, { id: input.id });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const teamMemberId = readString(input, "teamMemberId");
    if (!teamMemberId) throw new TeamOperationError("This form is missing the profile id.");
    const slug = await memberSlug(prisma, teamMemberId);
    const result = await prisma.teamExperience.deleteMany({ where: { id: parsed.data.id, teamMemberId } });
    if (result.count === 0) throw new TeamOperationError("This experience entry no longer exists on the profile.");
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.experience_deleted",
      entityType: "TeamExperience",
      entityId: parsed.data.id,
      metadata: { teamMemberId },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Experience entry removed." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not remove the experience entry.") };
  }
}

// ─── Education ───────────────────────────────────────────────────────────────

export async function createTeamEducation(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamEducationSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    const slug = await memberSlug(prisma, data.teamMemberId);
    await prisma.teamEducation.create({
      data: {
        teamMemberId: data.teamMemberId,
        institution: data.institution,
        qualificationEn: data.qualificationEn,
        qualificationFr: data.qualificationFr,
        fieldOfStudy: data.fieldOfStudy,
        descriptionEn: data.descriptionEn,
        descriptionFr: data.descriptionFr,
        startDate: data.startDate,
        endDate: data.endDate,
        credentialUrl: data.credentialUrl,
        sortOrder: data.sortOrder,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.education_created",
      entityType: "TeamEducation",
      entityId: data.teamMemberId,
      metadata: { institution: data.institution },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Education entry added." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not add the education entry.") };
  }
}

export async function updateTeamEducation(
  actor: TeamActor | null,
  id: string,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamEducationSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    const existing = await prisma.teamEducation.findFirst({
      where: { id, teamMemberId: data.teamMemberId },
      select: { id: true },
    });
    if (!existing) throw new TeamOperationError("This education entry no longer exists on the profile.");
    const slug = await memberSlug(prisma, data.teamMemberId);
    await prisma.teamEducation.update({
      where: { id },
      data: {
        institution: data.institution,
        qualificationEn: data.qualificationEn,
        qualificationFr: data.qualificationFr,
        fieldOfStudy: data.fieldOfStudy,
        descriptionEn: data.descriptionEn,
        descriptionFr: data.descriptionFr,
        startDate: data.startDate,
        endDate: data.endDate,
        credentialUrl: data.credentialUrl,
        sortOrder: data.sortOrder,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.education_updated",
      entityType: "TeamEducation",
      entityId: id,
      metadata: { teamMemberId: data.teamMemberId },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Education entry saved." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not save the education entry.") };
  }
}

export async function deleteTeamEducation(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamDeleteSchema, { id: input.id });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const teamMemberId = readString(input, "teamMemberId");
    if (!teamMemberId) throw new TeamOperationError("This form is missing the profile id.");
    const slug = await memberSlug(prisma, teamMemberId);
    const result = await prisma.teamEducation.deleteMany({ where: { id: parsed.data.id, teamMemberId } });
    if (result.count === 0) throw new TeamOperationError("This education entry no longer exists on the profile.");
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.education_deleted",
      entityType: "TeamEducation",
      entityId: parsed.data.id,
      metadata: { teamMemberId },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Education entry removed." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not remove the education entry.") };
  }
}

// ─── Certifications ──────────────────────────────────────────────────────────

export async function createTeamCertification(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamCertificationSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    const slug = await memberSlug(prisma, data.teamMemberId);
    await prisma.teamCertification.create({
      data: {
        teamMemberId: data.teamMemberId,
        name: data.name,
        issuingOrganization: data.issuingOrganization,
        issueDate: data.issueDate,
        expiryDate: data.expiryDate,
        credentialId: data.credentialId,
        credentialUrl: data.credentialUrl,
        description: data.description,
        sortOrder: data.sortOrder,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.certification_created",
      entityType: "TeamCertification",
      entityId: data.teamMemberId,
      metadata: { name: data.name },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Certification added." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not add the certification.") };
  }
}

export async function updateTeamCertification(
  actor: TeamActor | null,
  id: string,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamCertificationSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    const existing = await prisma.teamCertification.findFirst({
      where: { id, teamMemberId: data.teamMemberId },
      select: { id: true },
    });
    if (!existing) throw new TeamOperationError("This certification no longer exists on the profile.");
    const slug = await memberSlug(prisma, data.teamMemberId);
    await prisma.teamCertification.update({
      where: { id },
      data: {
        name: data.name,
        issuingOrganization: data.issuingOrganization,
        issueDate: data.issueDate,
        expiryDate: data.expiryDate,
        credentialId: data.credentialId,
        credentialUrl: data.credentialUrl,
        description: data.description,
        sortOrder: data.sortOrder,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.certification_updated",
      entityType: "TeamCertification",
      entityId: id,
      metadata: { teamMemberId: data.teamMemberId },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Certification saved." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not save the certification.") };
  }
}

export async function deleteTeamCertification(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamDeleteSchema, { id: input.id });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const teamMemberId = readString(input, "teamMemberId");
    if (!teamMemberId) throw new TeamOperationError("This form is missing the profile id.");
    const slug = await memberSlug(prisma, teamMemberId);
    const result = await prisma.teamCertification.deleteMany({ where: { id: parsed.data.id, teamMemberId } });
    if (result.count === 0) throw new TeamOperationError("This certification no longer exists on the profile.");
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.certification_deleted",
      entityType: "TeamCertification",
      entityId: parsed.data.id,
      metadata: { teamMemberId },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Certification removed." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not remove the certification.") };
  }
}

// ─── Portfolio ───────────────────────────────────────────────────────────────

async function resolveCaseStudyIds(prisma: PrismaClient, ids: string[]) {
  const unique = [...new Set(ids)];
  if (!unique.length) return [];
  const found = await prisma.caseStudy.findMany({ where: { id: { in: unique } }, select: { id: true } });
  if (found.length !== unique.length) {
    throw new TeamOperationError("One or more selected case studies no longer exist. Refresh and choose again.");
  }
  return unique;
}

export async function createTeamPortfolioItem(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const slug = generatedSlug(readString(input, "slug"), readString(input, "titleEn"));
    const parsed = parseTeamForm(teamPortfolioSchema, { ...input, slug });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    if (!data.slug) return { ok: false, message: "A valid portfolio slug is required." };
    const slugOfMember = await memberSlug(prisma, data.teamMemberId);
    const caseStudyIds = await resolveCaseStudyIds(prisma, data.caseStudyIds);

    await prisma.teamPortfolioItem.create({
      data: {
        teamMemberId: data.teamMemberId,
        slug: data.slug,
        titleEn: data.titleEn,
        titleFr: data.titleFr,
        descriptionEn: data.descriptionEn,
        descriptionFr: data.descriptionFr,
        roleEn: data.roleEn,
        roleFr: data.roleFr,
        projectUrl: data.projectUrl,
        repositoryUrl: data.repositoryUrl,
        coverImageUrl: data.coverImageUrl,
        coverImagePublicId: data.coverImagePublicId,
        coverImageAlt: data.coverImageAlt,
        galleryImages: data.galleryImages as unknown as Prisma.InputJsonValue,
        technologies: data.technologies,
        completionDate: data.completionDate,
        isFeatured: data.isFeatured,
        isPublished: data.isPublished,
        sortOrder: data.sortOrder,
        caseStudies: {
          create: caseStudyIds.map((caseStudyId) => ({ caseStudyId })),
        },
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.portfolio_created",
      entityType: "TeamPortfolioItem",
      entityId: data.teamMemberId,
      metadata: { slug: data.slug },
    });
    invalidateTeam([slugOfMember]);
    return { ok: true, message: `Portfolio item “${data.titleEn}” added.` };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not add the portfolio item.") };
  }
}

export async function updateTeamPortfolioItem(
  actor: TeamActor | null,
  id: string,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const teamMemberId = readString(input, "teamMemberId");
    if (!teamMemberId) throw new TeamOperationError("This form is missing the profile id.");
    const existing = await prisma.teamPortfolioItem.findFirst({
      where: { id, teamMemberId },
      select: {
        id: true,
        slug: true,
        coverImagePublicId: true,
        galleryImages: true,
      },
    });
    if (!existing) throw new TeamOperationError("This portfolio item no longer exists on the profile.");
    const slug = readString(input, "slug") || existing.slug || slugifyTeamValue(readString(input, "titleEn"));
    const parsed = parseTeamForm(teamPortfolioSchema, { ...input, slug });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    if (!data.slug) return { ok: false, message: "A valid portfolio slug is required." };
    const slugOfMember = await memberSlug(prisma, teamMemberId);
    const caseStudyIds = await resolveCaseStudyIds(prisma, data.caseStudyIds);

    await prisma.teamPortfolioItem.update({
      where: { id },
      data: {
        slug: data.slug,
        titleEn: data.titleEn,
        titleFr: data.titleFr,
        descriptionEn: data.descriptionEn,
        descriptionFr: data.descriptionFr,
        roleEn: data.roleEn,
        roleFr: data.roleFr,
        projectUrl: data.projectUrl,
        repositoryUrl: data.repositoryUrl,
        coverImageUrl: data.coverImageUrl,
        coverImagePublicId: data.coverImagePublicId,
        coverImageAlt: data.coverImageAlt,
        galleryImages: data.galleryImages as unknown as Prisma.InputJsonValue,
        technologies: data.technologies,
        completionDate: data.completionDate,
        isFeatured: data.isFeatured,
        isPublished: data.isPublished,
        sortOrder: data.sortOrder,
        caseStudies: {
          deleteMany: {},
          create: caseStudyIds.map((caseStudyId) => ({ caseStudyId })),
        },
      },
    });
    await cleanupCloudinary([
      existing.coverImagePublicId !== data.coverImagePublicId ? existing.coverImagePublicId : null,
      ...galleryPublicIds(existing.galleryImages).filter(
        (publicId) => !data.galleryImages.some((image) => image.publicId === publicId),
      ),
    ]);
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.portfolio_updated",
      entityType: "TeamPortfolioItem",
      entityId: id,
      metadata: { teamMemberId, slug: data.slug },
    });
    invalidateTeam([slugOfMember]);
    return { ok: true, message: `Portfolio item “${data.titleEn}” saved.` };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not save the portfolio item.") };
  }
}

export async function deleteTeamPortfolioItem(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamDeleteSchema, { id: input.id });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const teamMemberId = readString(input, "teamMemberId");
    if (!teamMemberId) throw new TeamOperationError("This form is missing the profile id.");
    const existing = await prisma.teamPortfolioItem.findFirst({
      where: { id: parsed.data.id, teamMemberId },
      select: { id: true, titleEn: true, coverImagePublicId: true, galleryImages: true },
    });
    if (!existing) throw new TeamOperationError("This portfolio item no longer exists on the profile.");
    const slugOfMember = await memberSlug(prisma, teamMemberId);
    await prisma.teamPortfolioItem.delete({ where: { id: parsed.data.id } });
    await cleanupCloudinary([existing.coverImagePublicId, ...galleryPublicIds(existing.galleryImages)]);
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.portfolio_deleted",
      entityType: "TeamPortfolioItem",
      entityId: parsed.data.id,
      metadata: { teamMemberId },
    });
    invalidateTeam([slugOfMember]);
    return { ok: true, message: `Portfolio item “${existing.titleEn}” removed.` };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not remove the portfolio item.") };
  }
}

// ─── Social links ────────────────────────────────────────────────────────────

export async function createTeamSocialLink(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamSocialLinkSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    const slug = await memberSlug(prisma, data.teamMemberId);
    await prisma.teamMemberSocialLink.create({
      data: {
        teamMemberId: data.teamMemberId,
        platform: data.platform,
        label: data.label,
        url: data.url,
        sortOrder: data.sortOrder,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.social_link_created",
      entityType: "TeamMemberSocialLink",
      entityId: data.teamMemberId,
      metadata: { platform: data.platform },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Social link added." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not add the social link.") };
  }
}

export async function updateTeamSocialLink(
  actor: TeamActor | null,
  id: string,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamSocialLinkSchema, input);
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const data = parsed.data;
    const existing = await prisma.teamMemberSocialLink.findFirst({
      where: { id, teamMemberId: data.teamMemberId },
      select: { id: true },
    });
    if (!existing) throw new TeamOperationError("This social link no longer exists on the profile.");
    const slug = await memberSlug(prisma, data.teamMemberId);
    await prisma.teamMemberSocialLink.update({
      where: { id },
      data: {
        platform: data.platform,
        label: data.label,
        url: data.url,
        sortOrder: data.sortOrder,
      },
    });
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.social_link_updated",
      entityType: "TeamMemberSocialLink",
      entityId: id,
      metadata: { teamMemberId: data.teamMemberId },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Social link saved." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not save the social link.") };
  }
}

export async function deleteTeamSocialLink(
  actor: TeamActor | null,
  input: Record<string, unknown>,
): Promise<TeamMutationResult> {
  try {
    const allowed = assertTeamPermission(actor, "team.manage");
    const prisma = requirePrisma();
    const parsed = parseTeamForm(teamDeleteSchema, { id: input.id });
    if (!parsed.ok) return { ok: false, message: parsed.message };
    const teamMemberId = readString(input, "teamMemberId");
    if (!teamMemberId) throw new TeamOperationError("This form is missing the profile id.");
    const slug = await memberSlug(prisma, teamMemberId);
    const result = await prisma.teamMemberSocialLink.deleteMany({
      where: { id: parsed.data.id, teamMemberId },
    });
    if (result.count === 0) throw new TeamOperationError("This social link no longer exists on the profile.");
    await writeAuditLog({
      actorId: allowed.id,
      action: "team.social_link_deleted",
      entityType: "TeamMemberSocialLink",
      entityId: parsed.data.id,
      metadata: { teamMemberId },
    });
    invalidateTeam([slug]);
    return { ok: true, message: "Social link removed." };
  } catch (error) {
    return { ok: false, message: friendlyTeamError(error, "Could not remove the social link.") };
  }
}
