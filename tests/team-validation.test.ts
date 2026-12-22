import { describe, expect, it } from "vitest";
import {
  formDataToObject,
  isSafeExternalUrl,
  isSafeImageUrl,
  normalizeSafeExternalUrl,
  normalizeSafeImageUrl,
  parseTeamForm,
  teamCertificationSchema,
  teamDepartmentDeleteSchema,
  teamDepartmentSchema,
  teamEducationSchema,
  teamExperienceSchema,
  teamGalleryImagesSchema,
  teamMemberBasicSchema,
  teamMemberBioSchema,
  teamMemberSeoSchema,
  teamMemberSkillSchema,
  teamPortfolioSchema,
  teamReorderSchema,
  teamSkillSchema,
  teamSlugSchema,
  teamSocialLinkSchema,
} from "@/lib/team/validation";
import {
  getTeamIndexPath,
  getTeamInquiryHref,
  getTeamMemberPath,
  normalizeTeamSlug,
  slugifyTeamValue,
} from "@/lib/team/constants";
import { projectInquirySchema } from "@/lib/validation";

const VALID_IMAGE_URL =
  "https://res.cloudinary.com/demo/image/upload/v1/techia/team/portrait/amina.jpg";

function basicInput(overrides: Record<string, unknown> = {}) {
  return {
    firstName: "Amina",
    lastName: "Nkeng",
    displayName: "Amina Nkeng",
    slug: "amina-nkeng",
    professionalTitleEn: "Product Designer",
    professionalTitleFr: "Designer produit",
    departmentId: "",
    relationshipType: "CORE_TEAM",
    availabilityStatus: "AVAILABLE",
    yearsOfExperience: "6",
    employmentStartDate: "2023-01-15",
    location: " Douala ",
    country: "Cameroon",
    isFounder: "on",
    isFeatured: "false",
    sortOrder: "2",
    profileImageUrl: VALID_IMAGE_URL,
    profileImagePublicId: "",
    profileImageAlt: "",
    coverImageUrl: "",
    coverImagePublicId: "",
    coverImageAlt: "",
    ...overrides,
  };
}

describe("team URL safety", () => {
  it("accepts only public https URLs for professional links", () => {
    expect(normalizeSafeExternalUrl("https://www.linkedin.com/in/amina-nkeng")).toBe(
      "https://www.linkedin.com/in/amina-nkeng",
    );
    expect(isSafeExternalUrl("https://github.com/amina")).toBe(true);

    for (const unsafe of [
      "http://www.linkedin.com/in/amina",
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "file:///etc/passwd",
      "https://user:pass@example.com/profile",
      "https://localhost/profile",
      "https://app.local/profile",
      "https://service.internal/profile",
      "https://127.0.0.1/profile",
      "https://10.0.0.8/profile",
      "https://169.254.169.254/latest/meta-data",
      "https://192.168.1.20/profile",
      "https://172.16.4.2/profile",
      "https://172.31.4.2/profile",
      "https://[::1]/profile",
      "https://intranet/profile",
      "",
      `https://example.com/${"a".repeat(500)}`,
    ]) {
      expect(normalizeSafeExternalUrl(unsafe)).toBeNull();
    }
  });

  it("allows public domains that happen to start with digits but are not IPs", () => {
    expect(normalizeSafeExternalUrl("https://172.32.0.1.example.com/")).not.toBeNull();
  });

  it("accepts https and safe site-relative image URLs only", () => {
    expect(normalizeSafeImageUrl(VALID_IMAGE_URL)).toBe(VALID_IMAGE_URL);
    expect(normalizeSafeImageUrl("/images/team/amina.jpg")).toBe("/images/team/amina.jpg");
    expect(isSafeImageUrl("/images/team/amina.jpg")).toBe(true);

    for (const unsafe of [
      "http://res.cloudinary.com/demo/image/upload/a.jpg",
      "javascript:alert(1)",
      "//evil.example.com/image.jpg",
      "/\\evil.example.com/image.jpg",
      "/admin/secret.png",
      "/api/private/photo.png",
      "data:image/png;base64,AAAA",
      "",
    ]) {
      expect(normalizeSafeImageUrl(unsafe)).toBeNull();
    }
  });
});

describe("team slug helpers", () => {
  it("normalizes and validates slugs", () => {
    expect(teamSlugSchema.parse("  Amina-Nkeng  ")).toBe("amina-nkeng");
    expect(teamSlugSchema.safeParse("a").success).toBe(false);
    expect(teamSlugSchema.safeParse("amina nkeng").success).toBe(false);
    expect(teamSlugSchema.safeParse("amina--nkeng").success).toBe(false);
    expect(teamSlugSchema.safeParse("-amina").success).toBe(false);
    expect(teamSlugSchema.safeParse("amina_nkeng").success).toBe(false);
    expect(teamSlugSchema.safeParse("a".repeat(121)).success).toBe(false);
  });

  it("builds slugs from names without inventing content", () => {
    expect(slugifyTeamValue("Équipe & Design")).toBe("equipe-and-design");
    expect(slugifyTeamValue("  Crème Brûlée  ")).toBe("creme-brulee");
    expect(normalizeTeamSlug("Amina Nkeng")).toBe("amina-nkeng");
    expect(slugifyTeamValue("---")).toBe("");
  });

  it("builds locale-aware paths and locale-neutral inquiry links", () => {
    expect(getTeamIndexPath("en")).toBe("/en/team");
    expect(getTeamIndexPath("fr")).toBe("/fr/team");
    expect(getTeamMemberPath("fr", "amina-nkeng")).toBe("/fr/team/amina-nkeng");
    expect(getTeamMemberPath("en", "amina nkeng")).toBe("/en/team/amina%20nkeng");
    expect(getTeamInquiryHref("en", "amina-nkeng")).toBe("/start-project?team=amina-nkeng");
    expect(getTeamInquiryHref("fr", "amina-nkeng")).toBe("/start-project?team=amina-nkeng");
    expect(getTeamInquiryHref("fr", "")).toBe("/start-project");
  });
});

describe("team member schemas", () => {
  it("parses and normalizes a valid basic profile form", () => {
    const parsed = teamMemberBasicSchema.safeParse(basicInput());
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data).toMatchObject({
      firstName: "Amina",
      lastName: "Nkeng",
      slug: "amina-nkeng",
      departmentId: null,
      relationshipType: "CORE_TEAM",
      availabilityStatus: "AVAILABLE",
      yearsOfExperience: 6,
      location: "Douala",
      country: "Cameroon",
      isFounder: true,
      isFeatured: false,
      sortOrder: 2,
      profileImageUrl: VALID_IMAGE_URL,
      profileImagePublicId: null,
      profileImageAlt: null,
      coverImageUrl: null,
    });
    expect(parsed.data.employmentStartDate).toBeInstanceOf(Date);
  });

  it("rejects invalid enums, images, numbers and missing required fields", () => {
    expect(teamMemberBasicSchema.safeParse(basicInput({ relationshipType: "INTERN" })).success).toBe(false);
    expect(teamMemberBasicSchema.safeParse(basicInput({ availabilityStatus: "MAYBE" })).success).toBe(false);
    expect(teamMemberBasicSchema.safeParse(basicInput({ profileImageUrl: "http://example.com/a.jpg" })).success).toBe(false);
    expect(teamMemberBasicSchema.safeParse(basicInput({ profileImageUrl: "javascript:alert(1)" })).success).toBe(false);
    expect(teamMemberBasicSchema.safeParse(basicInput({ yearsOfExperience: "71" })).success).toBe(false);
    expect(teamMemberBasicSchema.safeParse(basicInput({ yearsOfExperience: "-1" })).success).toBe(false);
    expect(teamMemberBasicSchema.safeParse(basicInput({ firstName: "  " })).success).toBe(false);
    expect(teamMemberBasicSchema.safeParse(basicInput({ professionalTitleEn: "x" })).success).toBe(false);
    expect(teamMemberBasicSchema.safeParse(basicInput({ slug: "Bad Slug" })).success).toBe(false);
  });

  it("requires a meaningful English short bio and trims optional text", () => {
    expect(teamMemberBioSchema.safeParse({ shortBioEn: "Too short" }).success).toBe(false);
    const parsed = teamMemberBioSchema.safeParse({
      shortBioEn: "Designs clear digital products for growing teams.",
      shortBioFr: "   ",
      biographyEn: "  A longer biography.  ",
      philosophyEn: "",
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.shortBioFr).toBeNull();
    expect(parsed.data.biographyEn).toBe("A longer biography.");
    expect(parsed.data.philosophyEn).toBeNull();
  });

  it("parses SEO fields as nullable text", () => {
    const parsed = teamMemberSeoSchema.parse({
      seoTitleEn: "  ",
      seoTitleFr: "Titre",
      seoDescriptionEn: "Description",
      seoDescriptionFr: "",
    });
    expect(parsed).toEqual({
      seoTitleEn: null,
      seoTitleFr: "Titre",
      seoDescriptionEn: "Description",
      seoDescriptionFr: null,
    });
  });
});

describe("team content schemas", () => {
  it("requires both English and French department names", () => {
    const valid = teamDepartmentSchema.safeParse({
      nameEn: "Design",
      nameFr: "Design",
      slug: "design",
      descriptionEn: "",
      descriptionFr: "",
      icon: "palette",
      sortOrder: "1",
      isActive: "on",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.descriptionEn).toBeNull();
      expect(valid.data.icon).toBe("palette");
      expect(valid.data.isActive).toBe(true);
    }
    expect(
      teamDepartmentSchema.safeParse({
        nameEn: "Design",
        nameFr: "",
        slug: "design",
        icon: "",
        sortOrder: "0",
        isActive: "",
      }).success,
    ).toBe(false);
    expect(
      teamDepartmentSchema.safeParse({
        nameEn: "Design",
        nameFr: "Design",
        slug: "design",
        icon: "not-an-icon",
        sortOrder: "0",
        isActive: "on",
      }).success,
    ).toBe(false);
  });

  it("validates skills and member-skill assignments", () => {
    expect(teamSkillSchema.safeParse({ name: "Figma", slug: "", category: "Design" }).success).toBe(true);
    expect(teamSkillSchema.safeParse({ name: "", slug: "figma" }).success).toBe(false);
    expect(
      teamMemberSkillSchema.safeParse({
        teamMemberId: "m1",
        skillId: "s1",
        isFeatured: "on",
        sortOrder: "3",
        proficiencyLevel: " Expert ",
      }).success,
    ).toBe(true);
  });

  it("validates experience date ranges", () => {
    const base = {
      teamMemberId: "m1",
      organization: "Acme",
      positionEn: "Engineer",
      startDate: "2024-01-01",
      endDate: "2023-01-01",
      isCurrent: "false",
    };
    const reversed = teamExperienceSchema.safeParse(base);
    expect(reversed.success).toBe(false);
    if (!reversed.success) {
      expect(reversed.error.issues[0]?.path).toEqual(["endDate"]);
    }
    expect(teamExperienceSchema.safeParse({ ...base, isCurrent: "true" }).success).toBe(true);
    expect(teamExperienceSchema.safeParse({ ...base, endDate: "2024-06-01" }).success).toBe(true);
    expect(teamExperienceSchema.safeParse({ ...base, startDate: "not-a-date" }).success).toBe(false);
  });

  it("validates education and certification date ranges and credential URLs", () => {
    const education = {
      teamMemberId: "m1",
      institution: "University of Douala",
      qualificationEn: "BSc Computer Science",
      startDate: "2020-01-01",
      endDate: "2019-01-01",
      credentialUrl: "https://example.com/credential",
    };
    expect(teamEducationSchema.safeParse(education).success).toBe(false);
    expect(teamEducationSchema.safeParse({ ...education, endDate: "2023-01-01" }).success).toBe(true);
    expect(
      teamEducationSchema.safeParse({ ...education, endDate: "2023-01-01", credentialUrl: "http://example.com" })
        .success,
    ).toBe(false);
    expect(
      teamEducationSchema.safeParse({ ...education, endDate: "2023-01-01", credentialUrl: "javascript:alert(1)" })
        .success,
    ).toBe(false);

    const certification = {
      teamMemberId: "m1",
      name: "Certified Product Designer",
      issuingOrganization: "Example Institute",
      issueDate: "2024-01-01",
      expiryDate: "2023-01-01",
      credentialUrl: "https://example.com/cert",
    };
    expect(teamCertificationSchema.safeParse(certification).success).toBe(false);
    expect(teamCertificationSchema.safeParse({ ...certification, expiryDate: "2026-01-01" }).success).toBe(true);
    expect(
      teamCertificationSchema.safeParse({ ...certification, expiryDate: "2026-01-01", credentialUrl: "ftp://example.com" })
        .success,
    ).toBe(false);
  });

  it("parses portfolio gallery JSON, technologies and case study ids", () => {
    const parsed = teamPortfolioSchema.safeParse({
      teamMemberId: "m1",
      titleEn: "Brand system",
      descriptionEn: "A complete brand identity system for a growing team.",
      slug: "brand-system",
      galleryImages: JSON.stringify([
        {
          url: VALID_IMAGE_URL,
          publicId: "techia/team/gallery/g1",
          alt: "Homepage",
        },
      ]),
      technologies: "Figma, Next.js\nPrisma",
      caseStudyIds: "cs-1, cs-2",
      projectUrl: "https://example.com/project",
      repositoryUrl: "https://github.com/example/repo",
      coverImageUrl: "/images/team/cover.jpg",
      isPublished: "true",
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.galleryImages).toHaveLength(1);
    expect(parsed.data.technologies).toEqual(["Figma", "Next.js", "Prisma"]);
    expect(parsed.data.caseStudyIds).toEqual(["cs-1", "cs-2"]);
    expect(parsed.data.isPublished).toBe(true);
    expect(parsed.data.coverImageUrl).toBe("/images/team/cover.jpg");
    expect(parsed.data.projectUrl).toBe("https://example.com/project");

    expect(
      teamPortfolioSchema.safeParse({
        teamMemberId: "m1",
        titleEn: "Broken gallery",
        descriptionEn: "A complete description for the portfolio item.",
        galleryImages: "{not-json",
      }).success,
    ).toBe(false);
    expect(
      teamPortfolioSchema.safeParse({
        teamMemberId: "m1",
        titleEn: "Unsafe gallery",
        descriptionEn: "A complete description for the portfolio item.",
        galleryImages: [{ url: "http://example.com/a.jpg" }],
      }).success,
    ).toBe(false);
    expect(
      teamPortfolioSchema.safeParse({
        teamMemberId: "m1",
        titleEn: "Short",
        descriptionEn: "Too short",
      }).success,
    ).toBe(false);
  });

  it("caps gallery images and validates social links and reorder payloads", () => {
    const image = { url: VALID_IMAGE_URL, alt: "Work" };
    expect(teamGalleryImagesSchema.safeParse(Array.from({ length: 12 }, () => image)).success).toBe(true);
    expect(teamGalleryImagesSchema.safeParse(Array.from({ length: 13 }, () => image)).success).toBe(false);

    expect(
      teamSocialLinkSchema.safeParse({
        teamMemberId: "m1",
        platform: "LINKEDIN",
        label: "LinkedIn",
        url: "https://www.linkedin.com/in/amina",
      }).success,
    ).toBe(true);
    expect(
      teamSocialLinkSchema.safeParse({
        teamMemberId: "m1",
        platform: "LINKEDIN",
        url: "http://www.linkedin.com/in/amina",
      }).success,
    ).toBe(false);
    expect(
      teamSocialLinkSchema.safeParse({
        teamMemberId: "m1",
        platform: "TIKTOK",
        url: "https://www.tiktok.com/@amina",
      }).success,
    ).toBe(false);

    expect(teamReorderSchema.safeParse({ ids: [] }).success).toBe(false);
    expect(teamReorderSchema.safeParse({ ids: ["a", "b"] }).success).toBe(true);
  });

  it("normalizes department delete reassignment input", () => {
    expect(teamDepartmentDeleteSchema.parse({ id: "d1", reassignTo: "   " })).toEqual({
      id: "d1",
      reassignTo: null,
    });
    expect(teamDepartmentDeleteSchema.parse({ id: "d1" })).toEqual({
      id: "d1",
      reassignTo: null,
    });
  });
});

describe("team form helpers", () => {
  it("converts FormData entries and ignores files", () => {
    const formData = new FormData();
    formData.append("name", "Amina");
    formData.append("tag", "a");
    formData.append("tag", "b");
    formData.append("file", new File(["x"], "photo.png", { type: "image/png" }));
    expect(formDataToObject(formData)).toEqual({ name: "Amina", tag: ["a", "b"] });
  });

  it("returns a readable first error with its field path", () => {
    const failure = parseTeamForm(teamSlugSchema, "a");
    expect(failure.ok).toBe(false);
    if (failure.ok) return;
    expect(failure.message).toContain("Slug must be at least 2 characters.");

    const success = parseTeamForm(teamMemberBioSchema, {
      shortBioEn: "A sufficiently detailed short biography.",
    });
    expect(success.ok).toBe(true);
  });
});

describe("project inquiry team attribution validation", () => {
  function inquiry(overrides: Record<string, unknown> = {}) {
    return {
      name: "Amina",
      email: "amina@example.com",
      phone: "+237600000000",
      country: "Cameroon",
      preferredLanguage: "English",
      businessType: "SME",
      need: "Website",
      budgetRange: "$1,000 - $3,000",
      timeline: "2-4 weeks",
      details: "A sufficiently detailed project brief for testing.",
      consent: true,
      ...overrides,
    };
  }

  it("accepts an optional, well-formed team member id", () => {
    const withoutId = projectInquirySchema.safeParse(inquiry());
    expect(withoutId.success).toBe(true);
    if (withoutId.success) expect(withoutId.data.teamMemberId).toBeUndefined();

    const trimmed = projectInquirySchema.safeParse(inquiry({ teamMemberId: "  cm123_abc-X  " }));
    expect(trimmed.success).toBe(true);
    if (trimmed.success) expect(trimmed.data.teamMemberId).toBe("cm123_abc-X");

    const blank = projectInquirySchema.safeParse(inquiry({ teamMemberId: "   " }));
    expect(blank.success).toBe(true);
    if (blank.success) expect(blank.data.teamMemberId).toBeUndefined();
  });

  it("rejects malformed or oversized team member ids", () => {
    for (const teamMemberId of ["has spaces", "<script>", "a".repeat(41), "id;drop"]) {
      expect(projectInquirySchema.safeParse(inquiry({ teamMemberId })).success).toBe(false);
    }
  });
});
