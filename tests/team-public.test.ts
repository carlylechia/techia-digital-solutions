import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@prisma/client";

vi.mock("next/cache", () => ({
  unstable_cache: (fn: unknown) => fn,
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
}));

import { getPrisma } from "@/lib/prisma";
import {
  getPublicTeamDirectory,
  getPublicTeamMemberProfile,
  getPublishedTeamMembersForSitemap,
  PUBLIC_TEAM_MEMBER_WHERE,
  resolvePublishedTeamMemberForInquiry,
  resolveTeamMemberForInquiryById,
} from "@/lib/team/queries";
import { toPublicTeamCard, toPublicTeamProfile } from "@/lib/team/localize";

function isLocalDatabase() {
  const raw = process.env.DATABASE_URL || "";
  if (!raw) return false;
  try {
    const host = new URL(raw).hostname.replace(/^\[|\]$/g, "");
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

const prisma = getPrisma();
const localDatabase = Boolean(prisma) && isLocalDatabase();

describe.skipIf(!localDatabase)("team public queries (local database)", () => {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const publishedSlug = `test-team-published-${suffix}`;
  const relatedPublishedSlug = `test-team-related-${suffix}`;
  const publishedInactiveSlug = `test-team-inactive-${suffix}`;
  const draftSlug = `test-team-draft-${suffix}`;
  const archivedSlug = `test-team-archived-${suffix}`;
  const inconsistentASlug = `test-team-inconsistent-a-${suffix}`;
  const inconsistentBSlug = `test-team-inconsistent-b-${suffix}`;

  const memberIds: string[] = [];
  const departmentIds: string[] = [];
  const skillIds: string[] = [];
  const caseStudyIds: string[] = [];
  let leadId: string | null = null;
  let inquiryId: string | null = null;

  let activeDepartmentId = "";
  let inactiveDepartmentId = "";
  let publishedId = "";
  let draftId = "";
  let publishedCaseStudySlug = "";
  let publishedPortfolioSlug = "";

  async function createMember(data: Prisma.TeamMemberUncheckedCreateInput) {
    const created = await prisma!.teamMember.create({ data });
    memberIds.push(created.id);
    return created;
  }

  beforeAll(async () => {
    if (!prisma) return;

    const activeDepartment = await prisma.teamDepartment.create({
      data: {
        nameEn: "Test Design",
        nameFr: "Design Test",
        slug: `test-team-design-${suffix}`,
        isActive: true,
        sortOrder: 1,
      },
    });
    activeDepartmentId = activeDepartment.id;
    departmentIds.push(activeDepartment.id);

    const inactiveDepartment = await prisma.teamDepartment.create({
      data: {
        nameEn: "Test Legacy",
        nameFr: "Ancien Test",
        slug: `test-team-legacy-${suffix}`,
        isActive: false,
        sortOrder: 2,
      },
    });
    inactiveDepartmentId = inactiveDepartment.id;
    departmentIds.push(inactiveDepartment.id);

    const skill = await prisma.teamSkill.create({
      data: {
        name: "Test Skill",
        slug: `test-team-skill-${suffix}`,
        category: "Design",
      },
    });
    skillIds.push(skill.id);

    const publishedCaseStudy = await prisma.caseStudy.create({
      data: {
        slug: `test-team-case-published-${suffix}`,
        title: "Published Test Case",
        description: "Published case study for team tests.",
        type: "web",
        content: { blocks: [] },
        published: true,
      },
    });
    publishedCaseStudySlug = publishedCaseStudy.slug;
    caseStudyIds.push(publishedCaseStudy.id);

    const hiddenCaseStudy = await prisma.caseStudy.create({
      data: {
        slug: `test-team-case-hidden-${suffix}`,
        title: "Hidden Test Case",
        description: "Unpublished case study for team tests.",
        type: "web",
        content: { blocks: [] },
        published: false,
      },
    });
    caseStudyIds.push(hiddenCaseStudy.id);

    const published = await createMember({
      slug: publishedSlug,
      firstName: "Test",
      lastName: "Published",
      displayName: "Test Published",
      professionalTitleEn: "Senior Product Designer",
      professionalTitleFr: "Designer produit senior",
      shortBioEn: "Designs clear digital products for growing teams.",
      shortBioFr: "Conçoit des produits numériques clairs.",
      biographyEn: "English biography paragraph.",
      biographyFr: "Paragraphe de biographie française.",
      philosophyEn: "Clarity first.",
      profileImageUrl: "https://res.cloudinary.com/demo/image/upload/v1/published.jpg",
      profileImagePublicId: "techia/team/portrait/published-secret",
      profileImageAlt: "Test Published",
      coverImageUrl: "https://res.cloudinary.com/demo/image/upload/v1/cover.jpg",
      coverImagePublicId: "techia/team/cover/cover-secret",
      location: "Douala",
      country: "Cameroon",
      relationshipType: "FREELANCE",
      departmentId: activeDepartment.id,
      yearsOfExperience: 7,
      availabilityStatus: "AVAILABLE",
      isFounder: true,
      isFeatured: true,
      status: "PUBLISHED",
      isPublished: true,
      publishedAt: new Date(),
      seoTitleEn: "Test Published SEO",
      seoTitleFr: "Test Published SEO FR",
      seoDescriptionEn: "SEO description",
      seoDescriptionFr: "Description SEO",
    });
    publishedId = published.id;

    await prisma.teamMemberSkill.create({
      data: {
        teamMemberId: published.id,
        skillId: skill.id,
        isFeatured: true,
        sortOrder: 0,
        proficiencyLevel: "Expert",
      },
    });
    await prisma.teamExperience.create({
      data: {
        teamMemberId: published.id,
        organization: "Test Studio",
        positionEn: "Senior Product Designer",
        positionFr: "Designer produit senior",
        startDate: new Date("2020-01-01T00:00:00.000Z"),
        isCurrent: true,
      },
    });
    await prisma.teamEducation.create({
      data: {
        teamMemberId: published.id,
        institution: "Test University",
        qualificationEn: "BSc Design",
        qualificationFr: "Licence Design",
        credentialUrl: "https://example.com/credential",
      },
    });
    await prisma.teamCertification.create({
      data: {
        teamMemberId: published.id,
        name: "Test Certification",
        issuingOrganization: "Test Institute",
        credentialUrl: "https://example.com/certification",
      },
    });
    await prisma.teamMemberSocialLink.createMany({
      data: [
        {
          teamMemberId: published.id,
          platform: "LINKEDIN",
          label: "LinkedIn",
          url: "https://www.linkedin.com/in/test-published",
          sortOrder: 0,
        },
        {
          teamMemberId: published.id,
          platform: "OTHER",
          label: "Unsafe link",
          url: "javascript:alert(1)",
          sortOrder: 1,
        },
      ],
    });

    publishedPortfolioSlug = `test-team-portfolio-${suffix}`;
    await prisma.teamPortfolioItem.create({
      data: {
        teamMemberId: published.id,
        slug: publishedPortfolioSlug,
        titleEn: "Test Portfolio",
        descriptionEn: "A published portfolio item for testing.",
        coverImagePublicId: "techia/team/portfolio/portfolio-secret",
        galleryImages: [
          {
            url: "https://res.cloudinary.com/demo/image/upload/v1/gallery.jpg",
            publicId: "techia/team/gallery/gallery-secret",
            alt: "Gallery image",
          },
          { url: "http://insecure.example.com/x.jpg", alt: "Rejected image" },
        ],
        technologies: ["Figma", "Next.js"],
        isPublished: true,
        caseStudies: {
          create: [
            { caseStudyId: publishedCaseStudy.id },
            { caseStudyId: hiddenCaseStudy.id },
          ],
        },
      },
    });
    await prisma.teamPortfolioItem.create({
      data: {
        teamMemberId: published.id,
        slug: `test-team-portfolio-hidden-${suffix}`,
        titleEn: "Hidden Portfolio",
        descriptionEn: "An unpublished portfolio item for testing.",
        isPublished: false,
      },
    });

    await createMember({
      slug: relatedPublishedSlug,
      firstName: "Test",
      lastName: "Related",
      displayName: "Test Related",
      professionalTitleEn: "Frontend Engineer",
      shortBioEn: "Builds accessible web interfaces for growing teams.",
      departmentId: activeDepartment.id,
      relationshipType: "CORE_TEAM",
      status: "PUBLISHED",
      isPublished: true,
      publishedAt: new Date(),
      sortOrder: 1,
    });

    await createMember({
      slug: publishedInactiveSlug,
      firstName: "Test",
      lastName: "Inactive",
      displayName: "Test Inactive Department",
      professionalTitleEn: "Marketing Strategist",
      shortBioEn: "Plans growth campaigns for service businesses.",
      departmentId: inactiveDepartment.id,
      relationshipType: "EMPLOYEE",
      status: "PUBLISHED",
      isPublished: true,
      publishedAt: new Date(),
      sortOrder: 2,
    });

    const draft = await createMember({
      slug: draftSlug,
      firstName: "Test",
      lastName: "Draft",
      displayName: "Test Draft",
      professionalTitleEn: "Draft Professional",
      shortBioEn: "A draft profile that must never be public.",
      departmentId: activeDepartment.id,
      status: "DRAFT",
      isPublished: false,
    });
    draftId = draft.id;

    await createMember({
      slug: archivedSlug,
      firstName: "Test",
      lastName: "Archived",
      displayName: "Test Archived",
      professionalTitleEn: "Archived Professional",
      shortBioEn: "An archived profile that must never be public.",
      departmentId: activeDepartment.id,
      status: "ARCHIVED",
      isPublished: false,
      archivedAt: new Date(),
    });

    await createMember({
      slug: inconsistentASlug,
      firstName: "Test",
      lastName: "InconsistentA",
      displayName: "Test Inconsistent A",
      professionalTitleEn: "Inconsistent Professional A",
      shortBioEn: "Published status but isPublished false must stay hidden.",
      departmentId: activeDepartment.id,
      status: "PUBLISHED",
      isPublished: false,
    });

    await createMember({
      slug: inconsistentBSlug,
      firstName: "Test",
      lastName: "InconsistentB",
      displayName: "Test Inconsistent B",
      professionalTitleEn: "Inconsistent Professional B",
      shortBioEn: "Draft status but isPublished true must stay hidden.",
      departmentId: activeDepartment.id,
      status: "DRAFT",
      isPublished: true,
    });

    const lead = await prisma.lead.create({
      data: {
        name: "Test Team Lead",
        email: `test-team-${suffix}@example.com`,
        source: "project_inquiry",
      },
    });
    leadId = lead.id;
    const inquiry = await prisma.projectInquiry.create({
      data: {
        leadId: lead.id,
        businessType: "SME",
        need: "Website",
        budgetRange: "$1,000 - $3,000",
        timeline: "2-4 weeks",
        details: "A test inquiry attributed to a published team member.",
        teamMemberId: published.id,
      },
    });
    inquiryId = inquiry.id;
  });

  afterAll(async () => {
    if (!prisma || !localDatabase) return;
    if (inquiryId) {
      await prisma.projectInquiry.deleteMany({ where: { id: inquiryId } }).catch(() => undefined);
    }
    if (leadId) {
      await prisma.lead.deleteMany({ where: { id: leadId } }).catch(() => undefined);
    }
    for (const id of memberIds) {
      await prisma.teamMember.deleteMany({ where: { id } }).catch(() => undefined);
    }
    for (const id of caseStudyIds) {
      await prisma.caseStudy.deleteMany({ where: { id } }).catch(() => undefined);
    }
    for (const id of departmentIds) {
      await prisma.teamDepartment.deleteMany({ where: { id } }).catch(() => undefined);
    }
    for (const id of skillIds) {
      await prisma.teamSkill.deleteMany({ where: { id } }).catch(() => undefined);
    }
  });

  it("enforces the public visibility rule in one shared filter", () => {
    expect(PUBLIC_TEAM_MEMBER_WHERE).toEqual({
      status: "PUBLISHED",
      isPublished: true,
      archivedAt: null,
    });
  });

  it("returns only public members and active departments, without internal fields", async () => {
    const directory = await getPublicTeamDirectory();
    const slugs = directory.members.map((member) => member.slug);

    expect(slugs).toContain(publishedSlug);
    expect(slugs).toContain(relatedPublishedSlug);
    expect(slugs).toContain(publishedInactiveSlug);
    for (const hidden of [draftSlug, archivedSlug, inconsistentASlug, inconsistentBSlug]) {
      expect(slugs).not.toContain(hidden);
    }

    const departmentSlugs = directory.departments.map((department) => department.slug);
    expect(departmentSlugs).toContain(`test-team-design-${suffix}`);
    expect(departmentSlugs).not.toContain(`test-team-legacy-${suffix}`);

    const rawPublished = directory.members.find((member) => member.slug === publishedSlug);
    expect(rawPublished).toBeTruthy();
    expect(rawPublished).not.toHaveProperty("relationshipType");
    expect(rawPublished).not.toHaveProperty("profileImagePublicId");
    expect(rawPublished).not.toHaveProperty("coverImagePublicId");
    const serialized = JSON.stringify(directory);
    expect(serialized).not.toContain("relationshipType");
    expect(serialized).not.toContain("FREELANCE");
    expect(serialized).not.toContain("profileImagePublicId");
    expect(serialized).not.toContain("techia/team/portrait/published-secret");
    expect(serialized).not.toContain("techia/team/cover/cover-secret");

    if (rawPublished) {
      const card = toPublicTeamCard("fr", rawPublished);
      expect(card.professionalTitle).toBe("Designer produit senior");
      expect(card.department).toEqual({
        name: "Design Test",
        slug: `test-team-design-${suffix}`,
      });
      expect(card.availability).toBe("Disponible pour de nouveaux projets");
    }
  });

  it("returns a public profile with only published portfolio items and visible case studies", async () => {
    const data = await getPublicTeamMemberProfile(publishedSlug);
    expect(data).not.toBeNull();
    if (!data) return;

    expect(data.member.id).toBe(publishedId);
    expect(data.member).not.toHaveProperty("relationshipType");
    expect(data.member).not.toHaveProperty("profileImagePublicId");
    expect(data.member).not.toHaveProperty("coverImagePublicId");
    expect(JSON.stringify(data.member)).not.toContain("techia/team/");

    const mapped = toPublicTeamProfile("fr", data.member);
    expect(mapped.displayName).toBe("Test Published");
    expect(mapped.professionalTitle).toBe("Designer produit senior");
    expect(mapped.biography).toBe("Paragraphe de biographie française.");
    expect(mapped.department).toEqual({
      name: "Design Test",
      slug: `test-team-design-${suffix}`,
    });
    expect(mapped.skills.map((skill) => skill.name)).toEqual(["Test Skill"]);
    expect(mapped.socialLinks).toEqual([
      {
        id: expect.any(String),
        platform: "LINKEDIN",
        label: "LinkedIn",
        url: "https://www.linkedin.com/in/test-published",
      },
    ]);
    expect(mapped.educations[0]?.credentialUrl).toBe("https://example.com/credential");
    expect(mapped.certifications[0]?.credentialUrl).toBe("https://example.com/certification");

    expect(mapped.portfolioItems).toHaveLength(1);
    expect(mapped.portfolioItems[0]?.slug).toBe(publishedPortfolioSlug);
    expect(mapped.portfolioItems[0]?.galleryImages).toEqual([
      {
        url: "https://res.cloudinary.com/demo/image/upload/v1/gallery.jpg",
        alt: "Gallery image",
      },
    ]);
    expect(mapped.portfolioItems[0]?.caseStudies).toEqual([
      { slug: publishedCaseStudySlug, title: "Published Test Case" },
    ]);

    const relatedSlugs = data.related.map((member) => member.slug);
    expect(relatedSlugs).toContain(relatedPublishedSlug);
    expect(relatedSlugs).not.toContain(publishedSlug);
    for (const hidden of [draftSlug, archivedSlug, inconsistentASlug, inconsistentBSlug]) {
      expect(relatedSlugs).not.toContain(hidden);
    }
    expect(data.related.every((member) => !("relationshipType" in member))).toBe(true);
  });

  it("hides inactive departments on public profiles and returns null for non-public slugs", async () => {
    const inactiveProfile = await getPublicTeamMemberProfile(publishedInactiveSlug);
    expect(inactiveProfile).not.toBeNull();
    if (inactiveProfile) {
      expect(inactiveProfile.member.department?.isActive).toBe(false);
      expect(toPublicTeamProfile("en", inactiveProfile.member).department).toBeNull();
    }

    for (const hidden of [draftSlug, archivedSlug, inconsistentASlug, inconsistentBSlug]) {
      expect(await getPublicTeamMemberProfile(hidden)).toBeNull();
    }
    expect(await getPublicTeamMemberProfile("")).toBeNull();
    expect(await getPublicTeamMemberProfile("a".repeat(141))).toBeNull();
  });

  it("lists only public members for the sitemap", async () => {
    const members = await getPublishedTeamMembersForSitemap();
    const slugs = members.map((member) => member.slug);
    expect(slugs).toContain(publishedSlug);
    expect(slugs).toContain(relatedPublishedSlug);
    expect(slugs).toContain(publishedInactiveSlug);
    for (const hidden of [draftSlug, archivedSlug, inconsistentASlug, inconsistentBSlug]) {
      expect(slugs).not.toContain(hidden);
    }
    const entry = members.find((member) => member.slug === publishedSlug);
    expect(entry?.updatedAt).toBeInstanceOf(Date);
  });

  it("resolves inquiry attribution only for published slugs but accepts any existing id", async () => {
    const resolved = await resolvePublishedTeamMemberForInquiry(publishedSlug);
    expect(resolved).toMatchObject({
      id: publishedId,
      slug: publishedSlug,
      displayName: "Test Published",
      professionalTitleEn: "Senior Product Designer",
      professionalTitleFr: "Designer produit senior",
    });
    for (const hidden of [draftSlug, archivedSlug, inconsistentASlug, inconsistentBSlug]) {
      expect(await resolvePublishedTeamMemberForInquiry(hidden)).toBeNull();
    }
    expect(await resolvePublishedTeamMemberForInquiry("")).toBeNull();
    expect(await resolvePublishedTeamMemberForInquiry("a".repeat(141))).toBeNull();

    const byId = await resolveTeamMemberForInquiryById(publishedId);
    expect(byId).toEqual({
      id: publishedId,
      displayName: "Test Published",
      slug: publishedSlug,
    });
    expect(await resolveTeamMemberForInquiryById(draftId)).not.toBeNull();
    expect(await resolveTeamMemberForInquiryById(draftSlug)).toBeNull();
    expect(await resolveTeamMemberForInquiryById("missing-team-member-id")).toBeNull();
  });

  it("stores inquiry attribution with SetNull-safe relations", async () => {
    if (!prisma || !inquiryId) return;
    const stored = await prisma.projectInquiry.findUnique({
      where: { id: inquiryId },
      include: { teamMember: { select: { id: true, slug: true, displayName: true } } },
    });
    expect(stored?.teamMemberId).toBe(publishedId);
    expect(stored?.teamMember).toEqual({
      id: publishedId,
      slug: publishedSlug,
      displayName: "Test Published",
    });
    expect(activeDepartmentId).toBeTruthy();
    expect(inactiveDepartmentId).toBeTruthy();
  });
});
