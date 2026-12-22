import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  prisma: null as unknown,
  audit: vi.fn(async () => undefined),
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
  deleteFromCloudinary: vi.fn(async () => ({ result: "ok" })),
}));

vi.mock("next/cache", () => ({
  unstable_cache: (fn: unknown) => fn,
  revalidateTag: state.revalidateTag,
  revalidatePath: state.revalidatePath,
}));

vi.mock("@/lib/prisma", () => ({
  getPrisma: () => state.prisma,
}));

vi.mock("@/lib/admin/session", () => ({
  writeAuditLog: state.audit,
}));

vi.mock("@/lib/cloudinary", () => ({
  deleteFromCloudinary: state.deleteFromCloudinary,
}));

import {
  assertTeamPermission,
  canHardDeleteTeam,
  canManageTeam,
  canPublishTeam,
  canViewTeam,
  getTeamPublishReadiness,
  isPublicTeamVisibility,
  TeamAuthorizationError,
  type TeamActor,
} from "@/lib/team/authorization";
import {
  addTeamMemberSkill,
  archiveTeamMember,
  createTeamDepartment,
  createTeamMember,
  createTeamPortfolioItem,
  createTeamSkill,
  createTeamSocialLink,
  deleteTeamDepartment,
  deleteTeamExperience,
  deleteTeamMember,
  deleteTeamPortfolioItem,
  deleteTeamSkill,
  publishTeamMember,
  removeTeamMemberSkill,
  reorderTeamMembers,
  restoreTeamMember,
  unpublishTeamMember,
  updateTeamExperience,
  updateTeamMemberBasic,
  updateTeamMemberBio,
  updateTeamPortfolioItem,
  updateTeamSocialLink,
} from "@/lib/team/service";

function makeActor(permissions: string[], roleLevel = 70): TeamActor {
  return { id: "admin-1", roleLevel, permissions };
}

const viewer = makeActor(["team.view"], 10);
const manager = makeActor(["team.view", "team.manage"], 45);
const publisher = makeActor(["team.view", "team.manage", "team.publish"], 70);
const superAdmin = makeActor(["team.view", "team.manage", "team.publish"], 100);

const validBasicInput = {
  firstName: "Amina",
  lastName: "Nkeng",
  displayName: "Amina Nkeng",
  slug: "amina-nkeng",
  professionalTitleEn: "Product Designer",
  relationshipType: "CORE_TEAM",
  availabilityStatus: "AVAILABLE",
};

const readyMember = {
  id: "member-1",
  slug: "amina-nkeng",
  displayName: "Amina Nkeng",
  firstName: "Amina",
  lastName: "Nkeng",
  professionalTitleEn: "Product Designer",
  shortBioEn: "Designs clear digital products for growing teams.",
  archivedAt: null,
  publishedAt: null,
};

function updateMock() {
  return vi.fn(async (args: { where: unknown; data: Record<string, unknown> }) => ({
    id: "member-1",
    where: args.where,
  }));
}

function createMock() {
  return vi.fn(async (args: { data: Record<string, unknown> }) => ({
    id: "member-1",
    slug: String(args.data.slug ?? ""),
    displayName: String(args.data.displayName ?? ""),
  }));
}

beforeEach(() => {
  vi.clearAllMocks();
  state.prisma = null;
});

describe("team authorization helpers", () => {
  it("checks each team permission independently and rejects missing actors", () => {
    expect(canViewTeam(null)).toBe(false);
    expect(canViewTeam(viewer)).toBe(true);
    expect(canViewTeam(manager)).toBe(true);
    expect(canManageTeam(viewer)).toBe(false);
    expect(canManageTeam(manager)).toBe(true);
    expect(canPublishTeam(manager)).toBe(false);
    expect(canPublishTeam(publisher)).toBe(true);
    expect(canViewTeam({ id: "x", roleLevel: 100, permissions: [] })).toBe(false);
  });

  it("restricts hard deletion to a super administrator who can publish", () => {
    expect(canHardDeleteTeam(publisher)).toBe(false);
    expect(canHardDeleteTeam(makeActor(["team.publish"], 99))).toBe(false);
    expect(canHardDeleteTeam(makeActor(["team.manage"], 100))).toBe(false);
    expect(canHardDeleteTeam(superAdmin)).toBe(true);
    expect(canHardDeleteTeam(null)).toBe(false);
  });

  it("throws descriptive authorization errors and returns the actor when allowed", () => {
    expect(() => assertTeamPermission(null, "team.view")).toThrow(TeamAuthorizationError);
    expect(() => assertTeamPermission(null, "team.view")).toThrow("Sign in again");
    expect(() => assertTeamPermission(viewer, "team.manage")).toThrow(
      "manage professional profiles",
    );
    expect(() => assertTeamPermission(manager, "team.publish")).toThrow(
      "publish, unpublish or archive professional profiles",
    );
    expect(assertTeamPermission(manager, "team.manage")).toBe(manager);
  });

  it("fails closed for public visibility unless all three conditions hold", () => {
    const now = new Date();
    expect(isPublicTeamVisibility({ status: "PUBLISHED", isPublished: true, archivedAt: null })).toBe(true);
    expect(isPublicTeamVisibility({ status: "DRAFT", isPublished: true, archivedAt: null })).toBe(false);
    expect(isPublicTeamVisibility({ status: "PUBLISHED", isPublished: false, archivedAt: null })).toBe(false);
    expect(isPublicTeamVisibility({ status: "PUBLISHED", isPublished: true, archivedAt: now })).toBe(false);
    expect(isPublicTeamVisibility({ status: "ARCHIVED", isPublished: false, archivedAt: now })).toBe(false);
    expect(isPublicTeamVisibility({})).toBe(false);
  });

  it("requires complete English profile data before publishing", () => {
    expect(getTeamPublishReadiness(readyMember)).toEqual({ ready: true, issues: [] });

    const incomplete = getTeamPublishReadiness({
      slug: "Bad Slug",
      firstName: " ",
      lastName: "",
      displayName: "",
      professionalTitleEn: "",
      shortBioEn: "Too short",
      archivedAt: new Date(),
    });
    expect(incomplete.ready).toBe(false);
    expect(incomplete.issues).toEqual(
      expect.arrayContaining([
        "Restore the archived profile before publishing it.",
        "First name is required.",
        "Last name is required.",
        "Display name is required.",
        "Professional title (EN) is required.",
        "Short bio (EN) must be at least 20 characters.",
        "A valid URL slug is required.",
      ]),
    );
    expect(getTeamPublishReadiness({ ...readyMember, shortBioEn: "a".repeat(19) }).ready).toBe(false);
    expect(getTeamPublishReadiness({ ...readyMember, shortBioEn: "a".repeat(20) }).ready).toBe(true);
    expect(getTeamPublishReadiness({ ...readyMember, slug: "amina_nkeng" }).ready).toBe(false);
  });
});

describe("team member service guards", () => {
  it("denies profile creation without team.manage before touching the database", async () => {
    const result = await createTeamMember(viewer, validBasicInput);
    expect(result.ok).toBe(false);
    expect(result.message).toContain("do not have permission to manage professional profiles");
    expect(state.prisma).toBeNull();
  });

  it("creates a draft profile with a generated slug and audit trail", async () => {
    const create = createMock();
    state.prisma = { teamMember: { create } };

    const result = await createTeamMember(manager, {
      ...validBasicInput,
      slug: "",
      displayName: "Élodie Mbarga",
      professionalTitleEn: "Brand Strategist",
    });

    expect(result.ok).toBe(true);
    expect(result.data).toEqual({ id: "member-1", slug: "elodie-mbarga" });
    const data = create.mock.calls[0][0].data;
    expect(data).toMatchObject({
      slug: "elodie-mbarga",
      status: "DRAFT",
      isPublished: false,
      archivedAt: null,
      shortBioEn: "",
      relationshipType: "CORE_TEAM",
    });
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: "admin-1",
        action: "team.member_created",
        entityType: "TeamMember",
        entityId: "member-1",
      }),
    );
    expect(state.revalidateTag).toHaveBeenCalledWith("team", "max");
    expect(state.revalidatePath).toHaveBeenCalledWith("/en/team/elodie-mbarga", "page");
  });

  it("rejects a non-existent department on create and update", async () => {
    const create = createMock();
    state.prisma = {
      teamDepartment: { findUnique: vi.fn(async () => null) },
      teamMember: { create },
    };
    const created = await createTeamMember(manager, {
      ...validBasicInput,
      departmentId: "missing-department",
    });
    expect(created.ok).toBe(false);
    expect(created.message).toBe("Select an existing department.");
    expect(create).not.toHaveBeenCalled();

    const update = updateMock();
    state.prisma = {
      teamDepartment: { findUnique: vi.fn(async () => null) },
      teamMember: {
        findUnique: vi.fn(async () => ({ id: "member-1", slug: "amina-nkeng" })),
        update,
      },
    };
    const updated = await updateTeamMemberBasic(manager, "member-1", {
      ...validBasicInput,
      departmentId: "missing-department",
    });
    expect(updated.ok).toBe(false);
    expect(update).not.toHaveBeenCalled();
  });

  it("turns duplicate slug errors into a readable message", async () => {
    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => ({ id: "member-1", slug: "amina-nkeng" })),
        update: vi.fn(async () => {
          throw { code: "P2002" };
        }),
      },
    };
    const result = await updateTeamMemberBasic(manager, "member-1", validBasicInput);
    expect(result.ok).toBe(false);
    expect(result.message).toContain("slug already exists");
    expect(state.audit).not.toHaveBeenCalled();
  });

  it("validates biography input and missing members", async () => {
    const update = updateMock();
    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => ({ id: "member-1", slug: "amina-nkeng" })),
        update,
      },
    };
    const invalid = await updateTeamMemberBio(manager, "member-1", { shortBioEn: "Too short" });
    expect(invalid.ok).toBe(false);
    expect(invalid.message).toContain("shortBioEn");
    expect(update).not.toHaveBeenCalled();

    const saved = await updateTeamMemberBio(manager, "member-1", {
      shortBioEn: "Designs clear digital products for growing teams.",
      biographyEn: "Long biography.",
    });
    expect(saved.ok).toBe(true);
    expect(update.mock.calls[0][0].data).toMatchObject({
      shortBioEn: "Designs clear digital products for growing teams.",
      biographyEn: "Long biography.",
      shortBioFr: null,
    });
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.member_updated", metadata: { section: "bio" } }),
    );

    state.prisma = { teamMember: { findUnique: vi.fn(async () => null) } };
    const missing = await updateTeamMemberBio(manager, "missing", {
      shortBioEn: "Designs clear digital products for growing teams.",
    });
    expect(missing.ok).toBe(false);
    expect(missing.message).toContain("no longer exists");
  });

  it("requires team.publish to publish and checks readiness before writing", async () => {
    const update = updateMock();
    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => readyMember),
        update,
      },
    };

    const denied = await publishTeamMember(manager, "member-1");
    expect(denied.ok).toBe(false);
    expect(denied.message).toContain("publish, unpublish or archive");
    expect(update).not.toHaveBeenCalled();

    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => ({ ...readyMember, shortBioEn: "Too short" })),
        update,
      },
    };
    const notReady = await publishTeamMember(publisher, "member-1");
    expect(notReady.ok).toBe(false);
    expect(notReady.message).toContain("not ready to publish");
    expect(notReady.message).toContain("Short bio (EN)");
    expect(update).not.toHaveBeenCalled();

    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => ({ ...readyMember, archivedAt: new Date() })),
        update,
      },
    };
    const archived = await publishTeamMember(publisher, "member-1");
    expect(archived.ok).toBe(false);
    expect(archived.message).toContain("Restore the archived profile");
    expect(update).not.toHaveBeenCalled();
  });

  it("publishes a ready profile and preserves an existing publishedAt", async () => {
    const update = updateMock();
    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => readyMember),
        update,
      },
    };
    const result = await publishTeamMember(publisher, "member-1");
    expect(result.ok).toBe(true);
    const data = update.mock.calls[0][0].data;
    expect(data).toMatchObject({
      status: "PUBLISHED",
      isPublished: true,
      archivedAt: null,
    });
    expect(data.publishedAt).toBeInstanceOf(Date);
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.member_published", entityId: "member-1" }),
    );

    const existingDate = new Date("2025-01-01T00:00:00.000Z");
    update.mockClear();
    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => ({ ...readyMember, publishedAt: existingDate })),
        update,
      },
    };
    await publishTeamMember(publisher, "member-1");
    expect(update.mock.calls[0][0].data.publishedAt).toBe(existingDate);
  });

  it("unpublishes to draft and refuses archived profiles", async () => {
    const update = updateMock();
    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => ({
          id: "member-1",
          slug: "amina-nkeng",
          displayName: "Amina Nkeng",
          status: "PUBLISHED",
        })),
        update,
      },
    };

    const denied = await unpublishTeamMember(manager, "member-1");
    expect(denied.ok).toBe(false);
    expect(update).not.toHaveBeenCalled();

    const result = await unpublishTeamMember(publisher, "member-1");
    expect(result.ok).toBe(true);
    expect(update.mock.calls[0][0].data).toEqual({
      status: "DRAFT",
      isPublished: false,
      archivedAt: null,
    });
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.member_unpublished" }),
    );

    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => ({
          id: "member-1",
          slug: "amina-nkeng",
          displayName: "Amina Nkeng",
          status: "ARCHIVED",
        })),
        update,
      },
    };
    const archived = await unpublishTeamMember(publisher, "member-1");
    expect(archived.ok).toBe(false);
    expect(archived.message).toContain("Restore the archived profile");
  });

  it("archives without deleting related records and restores as a draft", async () => {
    const update = updateMock();
    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => ({
          id: "member-1",
          slug: "amina-nkeng",
          displayName: "Amina Nkeng",
          archivedAt: null,
        })),
        update,
      },
    };
    const archived = await archiveTeamMember(publisher, "member-1");
    expect(archived.ok).toBe(true);
    expect(archived.message).toContain("Related experience, portfolio items and inquiries are preserved");
    const archiveData = update.mock.calls[0][0].data;
    expect(archiveData).toMatchObject({ status: "ARCHIVED", isPublished: false });
    expect(archiveData.archivedAt).toBeInstanceOf(Date);
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.member_archived" }),
    );

    update.mockClear();
    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => ({
          id: "member-1",
          slug: "amina-nkeng",
          displayName: "Amina Nkeng",
        })),
        update,
      },
    };
    const restored = await restoreTeamMember(publisher, "member-1");
    expect(restored.ok).toBe(true);
    expect(update.mock.calls[0][0].data).toEqual({
      status: "DRAFT",
      isPublished: false,
      archivedAt: null,
    });
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.member_restored" }),
    );
  });

  it("requires team.publish for archive and restore", async () => {
    expect((await archiveTeamMember(manager, "member-1")).ok).toBe(false);
    expect((await restoreTeamMember(manager, "member-1")).ok).toBe(false);
    expect(state.prisma).toBeNull();
  });
});

describe("team member hard deletion", () => {
  const archivedRow = {
    id: "member-1",
    slug: "amina-nkeng",
    displayName: "Amina Nkeng",
    status: "ARCHIVED",
    archivedAt: new Date("2026-01-01T00:00:00.000Z"),
    profileImagePublicId: "techia/team/portrait/p1",
    coverImagePublicId: "techia/team/cover/c1",
    portfolioItems: [
      {
        coverImagePublicId: "techia/team/portfolio/pf1",
        galleryImages: [
          { url: "https://res.cloudinary.com/demo/image/upload/v1/g1.jpg", publicId: "techia/team/gallery/g1" },
          { url: "https://res.cloudinary.com/demo/image/upload/v1/g2.jpg", publicId: "techia/team/gallery/g2" },
        ],
      },
      { coverImagePublicId: "other-folder/pf2", galleryImages: null },
    ],
  };

  it("denies hard deletion to non-super-admins even with team.publish", async () => {
    const result = await deleteTeamMember(publisher, "member-1", { confirmSlug: "amina-nkeng" });
    expect(result.ok).toBe(false);
    expect(result.message).toContain("Only a super administrator");
    expect(state.prisma).toBeNull();
  });

  it("requires an archived profile and exact slug confirmation", async () => {
    const remove = vi.fn(async () => ({}));
    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => ({ ...archivedRow, status: "PUBLISHED", archivedAt: null })),
        delete: remove,
      },
    };
    const notArchived = await deleteTeamMember(superAdmin, "member-1", { confirmSlug: "amina-nkeng" });
    expect(notArchived.ok).toBe(false);
    expect(notArchived.message).toContain("Archive this profile before permanently deleting it");
    expect(remove).not.toHaveBeenCalled();

    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => archivedRow),
        delete: remove,
      },
    };
    const wrongSlug = await deleteTeamMember(superAdmin, "member-1", { confirmSlug: "wrong-slug" });
    expect(wrongSlug.ok).toBe(false);
    expect(wrongSlug.message).toContain("Type the exact profile slug");
    expect(remove).not.toHaveBeenCalled();
  });

  it("deletes an archived profile and cleans only team Cloudinary assets", async () => {
    const remove = vi.fn(async () => ({}));
    state.prisma = {
      teamMember: {
        findUnique: vi.fn(async () => archivedRow),
        delete: remove,
      },
    };
    const result = await deleteTeamMember(superAdmin, "member-1", { confirmSlug: "amina-nkeng" });
    expect(result.ok).toBe(true);
    expect(remove).toHaveBeenCalledWith({ where: { id: "member-1" } });

    for (const publicId of [
      "techia/team/portrait/p1",
      "techia/team/cover/c1",
      "techia/team/portfolio/pf1",
      "techia/team/gallery/g1",
      "techia/team/gallery/g2",
    ]) {
      expect(state.deleteFromCloudinary).toHaveBeenCalledWith(publicId);
    }
    expect(state.deleteFromCloudinary).not.toHaveBeenCalledWith("other-folder/pf2");
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.member_deleted", entityId: "member-1" }),
    );
  });
});

describe("team reorder, departments and skills", () => {
  it("reorders existing profiles and rejects stale id lists", async () => {
    const update = updateMock();
    const transaction = vi.fn(async (operations: unknown[]) => operations);
    state.prisma = {
      teamMember: {
        findMany: vi.fn(async () => [{ id: "a" }, { id: "b" }]),
        update,
      },
      $transaction: transaction,
    };
    const result = await reorderTeamMembers(manager, { ids: ["a", "b"] });
    expect(result.ok).toBe(true);
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenNthCalledWith(1, { where: { id: "a" }, data: { sortOrder: 0 } });
    expect(update).toHaveBeenNthCalledWith(2, { where: { id: "b" }, data: { sortOrder: 1 } });
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.members_reordered" }),
    );

    update.mockClear();
    transaction.mockClear();
    state.prisma = {
      teamMember: {
        findMany: vi.fn(async () => [{ id: "a" }]),
        update,
      },
      $transaction: transaction,
    };
    const stale = await reorderTeamMembers(manager, { ids: ["a", "b"] });
    expect(stale.ok).toBe(false);
    expect(stale.message).toContain("no longer exist");
    expect(update).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();

    expect((await reorderTeamMembers(viewer, { ids: ["a"] })).ok).toBe(false);
  });

  it("deletes an empty department directly and requires reassignment when members exist", async () => {
    const remove = vi.fn(async () => ({}));
    const updateMany = vi.fn(async () => ({ count: 2 }));
    const transaction = vi.fn(async (operations: unknown[]) => operations);
    state.prisma = {
      teamDepartment: {
        findUnique: vi.fn(async () => ({ id: "dept-1", nameEn: "Design", _count: { members: 2 } })),
        delete: remove,
      },
      teamMember: { updateMany },
      $transaction: transaction,
    };

    const denied = await deleteTeamDepartment(manager, { id: "dept-1", reassignTo: "" });
    expect(denied.ok).toBe(false);
    expect(denied.message).toContain("still has 2 profile(s)");
    expect(remove).not.toHaveBeenCalled();

    const sameTarget = await deleteTeamDepartment(manager, { id: "dept-1", reassignTo: "dept-1" });
    expect(sameTarget.ok).toBe(false);
    expect(sameTarget.message).toContain("different department");

    const targetLookup = vi
      .fn()
      .mockResolvedValueOnce({ id: "dept-1", nameEn: "Design", _count: { members: 2 } })
      .mockResolvedValueOnce(null);
    state.prisma = {
      teamDepartment: { findUnique: targetLookup, delete: remove },
      teamMember: { updateMany },
      $transaction: transaction,
    };
    const missingTarget = await deleteTeamDepartment(manager, {
      id: "dept-1",
      reassignTo: "dept-missing",
    });
    expect(missingTarget.ok).toBe(false);
    expect(missingTarget.message).toContain("selected for reassignment no longer exists");

    const reassignLookup = vi
      .fn()
      .mockResolvedValueOnce({ id: "dept-1", nameEn: "Design", _count: { members: 2 } })
      .mockResolvedValueOnce({ id: "dept-2" });
    state.prisma = {
      teamDepartment: { findUnique: reassignLookup, delete: remove },
      teamMember: { updateMany },
      $transaction: transaction,
    };
    const reassigned = await deleteTeamDepartment(manager, {
      id: "dept-1",
      reassignTo: "dept-2",
    });
    expect(reassigned.ok).toBe(true);
    expect(reassigned.message).toContain("2 profile(s) reassigned");
    expect(updateMany).toHaveBeenCalledWith({
      where: { departmentId: "dept-1" },
      data: { departmentId: "dept-2" },
    });
    expect(remove).toHaveBeenCalledWith({ where: { id: "dept-1" } });
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "team.department_deleted",
        metadata: expect.objectContaining({ reassigned: 2, reassignTo: "dept-2" }),
      }),
    );

    remove.mockClear();
    transaction.mockClear();
    state.prisma = {
      teamDepartment: {
        findUnique: vi.fn(async () => ({ id: "dept-3", nameEn: "Marketing", _count: { members: 0 } })),
        delete: remove,
      },
      $transaction: transaction,
    };
    const empty = await deleteTeamDepartment(manager, { id: "dept-3", reassignTo: "" });
    expect(empty.ok).toBe(true);
    expect(empty.message).toBe("Department “Marketing” deleted.");
    expect(remove).toHaveBeenCalledWith({ where: { id: "dept-3" } });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("creates departments and skills with generated slugs", async () => {
    const departmentCreate = vi.fn(async (args: { data: Record<string, unknown> }) => {
      void args;
      return { id: "dept-1", slug: "brand-design" };
    });
    state.prisma = { teamDepartment: { create: departmentCreate } };
    const department = await createTeamDepartment(manager, {
      nameEn: "Brand Design",
      nameFr: "Design de marque",
      slug: "",
      icon: "palette",
      sortOrder: "0",
      isActive: "on",
    });
    expect(department.ok).toBe(true);
    expect(departmentCreate.mock.calls[0][0].data).toMatchObject({
      nameEn: "Brand Design",
      nameFr: "Design de marque",
      slug: "brand-design",
      isActive: true,
    });
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.department_created" }),
    );

    const skillCreate = vi.fn(async (args: { data: Record<string, unknown> }) => {
      void args;
      return { id: "skill-1", slug: "next-js" };
    });
    state.prisma = { teamSkill: { create: skillCreate } };
    const skill = await createTeamSkill(manager, { name: "Next.js", slug: "", category: "Engineering" });
    expect(skill.ok).toBe(true);
    expect(skillCreate.mock.calls[0][0].data).toMatchObject({ slug: "next-js", category: "Engineering" });
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.skill_created" }),
    );
  });

  it("blocks deleting a skill that is still assigned to members", async () => {
    const remove = vi.fn(async () => ({}));
    state.prisma = {
      teamSkill: {
        findUnique: vi.fn(async () => ({ id: "skill-1", name: "Figma", _count: { members: 2 } })),
        delete: remove,
      },
    };
    const blocked = await deleteTeamSkill(manager, "skill-1");
    expect(blocked.ok).toBe(false);
    expect(blocked.message).toContain("assigned to 2 profile(s)");
    expect(remove).not.toHaveBeenCalled();

    state.prisma = {
      teamSkill: {
        findUnique: vi.fn(async () => ({ id: "skill-1", name: "Figma", _count: { members: 0 } })),
        delete: remove,
      },
    };
    const deleted = await deleteTeamSkill(manager, "skill-1");
    expect(deleted.ok).toBe(true);
    expect(remove).toHaveBeenCalledWith({ where: { id: "skill-1" } });
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.skill_deleted" }),
    );
  });

  it("blocks duplicate skill assignments and removes scoped assignments", async () => {
    const assign = vi.fn(async () => ({}));
    state.prisma = {
      teamMember: { findUnique: vi.fn(async () => ({ slug: "amina-nkeng" })) },
      teamSkill: { findUnique: vi.fn(async () => ({ name: "Figma" })) },
      teamMemberSkill: {
        findUnique: vi.fn(async () => ({ skillId: "skill-1" })),
        create: assign,
      },
    };
    const duplicate = await addTeamMemberSkill(manager, {
      teamMemberId: "member-1",
      skillId: "skill-1",
    });
    expect(duplicate.ok).toBe(false);
    expect(duplicate.message).toContain("already assigned");
    expect(assign).not.toHaveBeenCalled();

    state.prisma = {
      teamMember: { findUnique: vi.fn(async () => ({ slug: "amina-nkeng" })) },
      teamSkill: { findUnique: vi.fn(async () => ({ name: "Figma" })) },
      teamMemberSkill: {
        findUnique: vi.fn(async () => null),
        create: assign,
      },
    };
    const added = await addTeamMemberSkill(manager, {
      teamMemberId: "member-1",
      skillId: "skill-1",
      isFeatured: "on",
      sortOrder: "1",
    });
    expect(added.ok).toBe(true);
    expect(assign).toHaveBeenCalledWith({
      data: {
        teamMemberId: "member-1",
        skillId: "skill-1",
        isFeatured: true,
        sortOrder: 1,
        proficiencyLevel: null,
      },
    });

    const deleteMany = vi.fn(async () => ({ count: 0 }));
    state.prisma = {
      teamMember: { findUnique: vi.fn(async () => ({ slug: "amina-nkeng" })) },
      teamMemberSkill: { deleteMany },
    };
    const missing = await removeTeamMemberSkill(manager, {
      teamMemberId: "member-1",
      skillId: "skill-1",
    });
    expect(missing.ok).toBe(false);
    expect(missing.message).toContain("no longer assigned");

    deleteMany.mockResolvedValueOnce({ count: 1 });
    const removed = await removeTeamMemberSkill(manager, {
      teamMemberId: "member-1",
      skillId: "skill-1",
    });
    expect(removed.ok).toBe(true);
    expect(deleteMany).toHaveBeenCalledWith({
      where: { teamMemberId: "member-1", skillId: "skill-1" },
    });
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.member_skill_removed" }),
    );
  });
});

describe("team child record ownership and validation", () => {
  it("checks experience ownership on update and delete", async () => {
    const update = updateMock();
    const input = {
      teamMemberId: "member-1",
      organization: "Acme",
      positionEn: "Engineer",
      startDate: "2024-01-01",
      isCurrent: "on",
    };
    state.prisma = {
      teamExperience: {
        findFirst: vi.fn(async () => null),
        update,
      },
    };
    const denied = await updateTeamExperience(manager, "exp-1", input);
    expect(denied.ok).toBe(false);
    expect(denied.message).toContain("no longer exists on the profile");
    expect(update).not.toHaveBeenCalled();

    const deleteMany = vi.fn(async () => ({ count: 0 }));
    state.prisma = {
      teamMember: { findUnique: vi.fn(async () => ({ slug: "amina-nkeng" })) },
      teamExperience: { deleteMany },
    };
    const missing = await deleteTeamExperience(manager, { id: "exp-1", teamMemberId: "member-1" });
    expect(missing.ok).toBe(false);
    expect(deleteMany).toHaveBeenCalledWith({
      where: { id: "exp-1", teamMemberId: "member-1" },
    });

    deleteMany.mockResolvedValueOnce({ count: 1 });
    const removed = await deleteTeamExperience(manager, { id: "exp-1", teamMemberId: "member-1" });
    expect(removed.ok).toBe(true);
    expect(state.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "team.experience_deleted" }),
    );
  });

  it("validates case study references and portfolio ownership", async () => {
    const portfolioCreate = vi.fn(async (args: { data: Record<string, unknown> }) => {
      void args;
      return {};
    });
    const basePortfolio = {
      teamMemberId: "member-1",
      titleEn: "Brand system",
      descriptionEn: "A complete brand identity system for a growing team.",
      slug: "brand-system",
      caseStudyIds: "cs-1,cs-2",
      isPublished: "on",
    };
    state.prisma = {
      teamMember: { findUnique: vi.fn(async () => ({ slug: "amina-nkeng" })) },
      caseStudy: { findMany: vi.fn(async () => [{ id: "cs-1" }]) },
      teamPortfolioItem: { create: portfolioCreate },
    };
    const invalidCaseStudies = await createTeamPortfolioItem(manager, basePortfolio);
    expect(invalidCaseStudies.ok).toBe(false);
    expect(invalidCaseStudies.message).toContain("case studies no longer exist");
    expect(portfolioCreate).not.toHaveBeenCalled();

    state.prisma = {
      teamMember: { findUnique: vi.fn(async () => ({ slug: "amina-nkeng" })) },
      caseStudy: { findMany: vi.fn(async () => [{ id: "cs-1" }]) },
      teamPortfolioItem: { create: portfolioCreate },
    };
    const created = await createTeamPortfolioItem(manager, {
      ...basePortfolio,
      caseStudyIds: "cs-1",
      technologies: "Figma, Next.js",
    });
    expect(created.ok).toBe(true);
    expect(portfolioCreate.mock.calls[0][0].data).toMatchObject({
      teamMemberId: "member-1",
      slug: "brand-system",
      isPublished: true,
      technologies: ["Figma", "Next.js"],
      caseStudies: { create: [{ caseStudyId: "cs-1" }] },
    });

    const update = updateMock();
    state.prisma = {
      teamPortfolioItem: {
        findFirst: vi.fn(async () => null),
        update,
      },
    };
    const notOwned = await updateTeamPortfolioItem(manager, "portfolio-1", {
      teamMemberId: "member-1",
    });
    expect(notOwned.ok).toBe(false);
    expect(notOwned.message).toContain("no longer exists on the profile");
    expect(update).not.toHaveBeenCalled();

    state.prisma = {
      teamPortfolioItem: {
        findFirst: vi.fn(async () => ({ id: "portfolio-1", slug: "brand-system" })),
        update,
      },
      teamMember: { findUnique: vi.fn(async () => ({ slug: "amina-nkeng" })) },
      caseStudy: { findMany: vi.fn(async () => []) },
    };
    const updateMissingCase = await updateTeamPortfolioItem(manager, "portfolio-1", {
      ...basePortfolio,
      caseStudyIds: "cs-missing",
    });
    expect(updateMissingCase.ok).toBe(false);
    expect(updateMissingCase.message).toContain("case studies no longer exist");
    expect(update).not.toHaveBeenCalled();
  });

  it("scopes portfolio deletes to the owning profile and cleans team assets", async () => {
    const remove = vi.fn(async () => ({}));
    state.prisma = {
      teamPortfolioItem: {
        findFirst: vi.fn(async () => null),
        delete: remove,
      },
    };
    const denied = await deleteTeamPortfolioItem(manager, {
      id: "portfolio-1",
      teamMemberId: "member-1",
    });
    expect(denied.ok).toBe(false);
    expect(denied.message).toContain("no longer exists on the profile");
    expect(remove).not.toHaveBeenCalled();

    state.prisma = {
      teamMember: { findUnique: vi.fn(async () => ({ slug: "amina-nkeng" })) },
      teamPortfolioItem: {
        findFirst: vi.fn(async () => ({
          id: "portfolio-1",
          titleEn: "Brand system",
          coverImagePublicId: "techia/team/portfolio/pf1",
          galleryImages: [
            { url: "https://res.cloudinary.com/demo/image/upload/v1/g1.jpg", publicId: "techia/team/gallery/g1" },
            { url: "https://res.cloudinary.com/demo/image/upload/v1/g2.jpg", publicId: "outside/g2" },
          ],
        })),
        delete: remove,
      },
    };
    const deleted = await deleteTeamPortfolioItem(manager, {
      id: "portfolio-1",
      teamMemberId: "member-1",
    });
    expect(deleted.ok).toBe(true);
    expect(remove).toHaveBeenCalledWith({ where: { id: "portfolio-1" } });
    expect(state.deleteFromCloudinary).toHaveBeenCalledWith("techia/team/portfolio/pf1");
    expect(state.deleteFromCloudinary).toHaveBeenCalledWith("techia/team/gallery/g1");
    expect(state.deleteFromCloudinary).not.toHaveBeenCalledWith("outside/g2");
  });

  it("validates social URLs and checks social link ownership", async () => {
    state.prisma = {};
    const unsafe = await createTeamSocialLink(manager, {
      teamMemberId: "member-1",
      platform: "LINKEDIN",
      url: "javascript:alert(1)",
    });
    expect(unsafe.ok).toBe(false);
    expect(unsafe.message).toContain("valid public https:// URL");

    const update = updateMock();
    state.prisma = {
      teamMemberSocialLink: {
        findFirst: vi.fn(async () => null),
        update,
      },
    };
    const notOwned = await updateTeamSocialLink(manager, "social-1", {
      teamMemberId: "member-1",
      platform: "LINKEDIN",
      url: "https://www.linkedin.com/in/amina",
    });
    expect(notOwned.ok).toBe(false);
    expect(notOwned.message).toContain("no longer exists on the profile");
    expect(update).not.toHaveBeenCalled();
  });
});
