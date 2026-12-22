import "server-only";

import type { Prisma, TeamRelationshipType } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import { TEAM_RELATIONSHIP_TYPES } from "./constants";
import { publicTeamProfileSelect } from "./queries";

const ADMIN_PAGE_SIZE = 20;

export type TeamAdminListFilters = {
  q?: string;
  departmentId?: string;
  status?: string;
  relationshipType?: string;
  sort?: string;
  page?: number;
};

const emptyOverview = {
  stats: {
    total: 0,
    published: 0,
    draft: 0,
    archived: 0,
    featured: 0,
    departments: 0,
    skills: 0,
  },
  departments: [] as Array<{
    id: string;
    nameEn: string;
    nameFr: string;
    slug: string;
    isActive: boolean;
    memberCount: number;
  }>,
  recent: [] as Array<{
    id: string;
    slug: string;
    displayName: string;
    professionalTitleEn: string;
    status: string;
    isFeatured: boolean;
    updatedAt: Date;
    departmentNameEn: string | null;
    departmentNameFr: string | null;
  }>,
};

export async function getTeamAdminOverview() {
  const prisma = getPrisma();
  if (!prisma) return emptyOverview;

  const [
    total,
    published,
    draft,
    archived,
    featured,
    departmentCount,
    skillCount,
    departments,
    recent,
  ] = await Promise.all([
    prisma.teamMember.count(),
    prisma.teamMember.count({ where: { status: "PUBLISHED", isPublished: true, archivedAt: null } }),
    prisma.teamMember.count({ where: { status: "DRAFT", archivedAt: null } }),
    prisma.teamMember.count({ where: { status: "ARCHIVED" } }),
    prisma.teamMember.count({ where: { isFeatured: true, status: "PUBLISHED", isPublished: true, archivedAt: null } }),
    prisma.teamDepartment.count(),
    prisma.teamSkill.count(),
    prisma.teamDepartment.findMany({
      orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
      select: {
        id: true,
        nameEn: true,
        nameFr: true,
        slug: true,
        isActive: true,
        _count: { select: { members: true } },
      },
    }),
    prisma.teamMember.findMany({
      orderBy: { updatedAt: "desc" },
      take: 6,
      select: {
        id: true,
        slug: true,
        displayName: true,
        professionalTitleEn: true,
        status: true,
        isFeatured: true,
        updatedAt: true,
        department: { select: { nameEn: true, nameFr: true } },
      },
    }),
  ]);

  return {
    stats: {
      total,
      published,
      draft,
      archived,
      featured,
      departments: departmentCount,
      skills: skillCount,
    },
    departments: departments.map((department) => ({
      id: department.id,
      nameEn: department.nameEn,
      nameFr: department.nameFr,
      slug: department.slug,
      isActive: department.isActive,
      memberCount: department._count.members,
    })),
    recent: recent.map((member) => ({
      id: member.id,
      slug: member.slug,
      displayName: member.displayName,
      professionalTitleEn: member.professionalTitleEn,
      status: member.status,
      isFeatured: member.isFeatured,
      updatedAt: member.updatedAt,
      departmentNameEn: member.department?.nameEn ?? null,
      departmentNameFr: member.department?.nameFr ?? null,
    })),
  };
}

export type TeamAdminOverviewData = Awaited<ReturnType<typeof getTeamAdminOverview>>;

export async function listTeamMembersAdmin(filters: TeamAdminListFilters = {}) {
  const prisma = getPrisma();
  const page = Math.max(1, Number.isFinite(filters.page) ? Math.floor(filters.page || 1) : 1);
  if (!prisma) {
    return { items: [], total: 0, page, pageCount: 1 };
  }

  const where: Prisma.TeamMemberWhereInput = {};
  const q = (filters.q || "").trim().slice(0, 100);
  if (q) {
    where.OR = [
      { displayName: { contains: q, mode: "insensitive" } },
      { firstName: { contains: q, mode: "insensitive" } },
      { lastName: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { professionalTitleEn: { contains: q, mode: "insensitive" } },
      { professionalTitleFr: { contains: q, mode: "insensitive" } },
    ];
  }
  if (filters.departmentId) where.departmentId = filters.departmentId;
  if (filters.status === "PUBLISHED") {
    where.status = "PUBLISHED";
  } else if (filters.status === "DRAFT") {
    where.status = "DRAFT";
  } else if (filters.status === "ARCHIVED") {
    where.status = "ARCHIVED";
  }
  if (filters.relationshipType && (TEAM_RELATIONSHIP_TYPES as readonly string[]).includes(filters.relationshipType)) {
    where.relationshipType = filters.relationshipType as TeamRelationshipType;
  }

  const orderBy: Prisma.TeamMemberOrderByWithRelationInput[] =
    filters.sort === "created"
      ? [{ createdAt: "desc" }]
      : filters.sort === "order"
        ? [{ sortOrder: "asc" }, { displayName: "asc" }]
        : [{ displayName: "asc" }];

  const [total, items] = await Promise.all([
    prisma.teamMember.count({ where }),
    prisma.teamMember.findMany({
      where,
      orderBy,
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        slug: true,
        displayName: true,
        firstName: true,
        lastName: true,
        professionalTitleEn: true,
        professionalTitleFr: true,
        profileImageUrl: true,
        status: true,
        isPublished: true,
        archivedAt: true,
        isFeatured: true,
        isFounder: true,
        sortOrder: true,
        relationshipType: true,
        availabilityStatus: true,
        updatedAt: true,
        publishedAt: true,
        department: { select: { id: true, nameEn: true, nameFr: true, slug: true } },
        _count: { select: { skills: true, experiences: true, portfolioItems: true, inquiries: true } },
      },
    }),
  ]);

  return {
    items,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
  };
}

export type TeamAdminListData = Awaited<ReturnType<typeof listTeamMembersAdmin>>;
export type TeamAdminListItem = TeamAdminListData["items"][number];

export async function getTeamMemberAdminDetail(id: string) {
  const prisma = getPrisma();
  if (!prisma || !id) return null;

  const [member, departments, skills, caseStudies] = await Promise.all([
    prisma.teamMember.findUnique({
      where: { id },
      include: {
        department: { select: { id: true, nameEn: true, nameFr: true, slug: true, isActive: true } },
        skills: {
          orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
          include: { skill: { select: { id: true, name: true, slug: true, category: true } } },
        },
        experiences: { orderBy: [{ sortOrder: "asc" }, { startDate: "desc" }] },
        educations: { orderBy: [{ sortOrder: "asc" }, { endDate: "desc" }] },
        certifications: { orderBy: [{ sortOrder: "asc" }, { issueDate: "desc" }] },
        portfolioItems: {
          orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
          include: {
            caseStudies: {
              include: {
                caseStudy: { select: { id: true, slug: true, title: true, published: true } },
              },
            },
          },
        },
        socialLinks: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
        projectAssignments: {
          orderBy: { createdAt: "desc" },
          include: {
            client: { select: { id: true, name: true } },
            clientProject: { select: { id: true, title: true } },
          },
        },
        _count: { select: { inquiries: true } },
      },
    }),
    prisma.teamDepartment.findMany({
      orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
      select: {
        id: true,
        nameEn: true,
        nameFr: true,
        slug: true,
        isActive: true,
        _count: { select: { members: true } },
      },
    }),
    prisma.teamSkill.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, category: true },
    }),
    prisma.caseStudy.findMany({
      orderBy: [{ title: "asc" }],
      select: { id: true, slug: true, title: true, published: true },
    }),
  ]);

  if (!member) return null;

  return {
    member,
    departments: departments.map((department) => ({
      id: department.id,
      nameEn: department.nameEn,
      nameFr: department.nameFr,
      slug: department.slug,
      isActive: department.isActive,
      memberCount: department._count.members,
    })),
    skills,
    caseStudies,
  };
}

export type TeamMemberAdminDetail = NonNullable<Awaited<ReturnType<typeof getTeamMemberAdminDetail>>>;
export type TeamAdminMember = TeamMemberAdminDetail["member"];

export async function getTeamMemberPreviewRow(id: string) {
  const prisma = getPrisma();
  if (!prisma || !id) return null;
  return prisma.teamMember.findUnique({
    where: { id },
    select: {
      ...publicTeamProfileSelect,
      status: true,
      isPublished: true,
      archivedAt: true,
      relationshipType: true,
      seoTitleEn: true,
      seoTitleFr: true,
      seoDescriptionEn: true,
      seoDescriptionFr: true,
    },
  });
}

export type TeamMemberPreviewRow = NonNullable<Awaited<ReturnType<typeof getTeamMemberPreviewRow>>>;

export async function listTeamDepartmentsAdmin() {
  const prisma = getPrisma();
  if (!prisma) return [];
  const departments = await prisma.teamDepartment.findMany({
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    include: { _count: { select: { members: true } } },
  });
  return departments.map((department) => ({
    id: department.id,
    nameEn: department.nameEn,
    nameFr: department.nameFr,
    slug: department.slug,
    descriptionEn: department.descriptionEn,
    descriptionFr: department.descriptionFr,
    icon: department.icon,
    sortOrder: department.sortOrder,
    isActive: department.isActive,
    memberCount: department._count.members,
    updatedAt: department.updatedAt,
  }));
}

export type TeamAdminDepartment = Awaited<ReturnType<typeof listTeamDepartmentsAdmin>>[number];

export async function listTeamSkillsAdmin() {
  const prisma = getPrisma();
  if (!prisma) return [];
  const skills = await prisma.teamSkill.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
    include: { _count: { select: { members: true } } },
  });
  return skills.map((skill) => ({
    id: skill.id,
    name: skill.name,
    slug: skill.slug,
    category: skill.category,
    description: skill.description,
    memberCount: skill._count.members,
    updatedAt: skill.updatedAt,
  }));
}

export type TeamAdminSkill = Awaited<ReturnType<typeof listTeamSkillsAdmin>>[number];

export { ADMIN_PAGE_SIZE };
