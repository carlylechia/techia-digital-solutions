import { describe, expect, it } from "vitest";
import { siteConfig } from "@/content/site";
import { fitDescription, fitTitle } from "@/lib/metadata-text";
import { teamCopy } from "@/lib/team/copy";
import {
  highlightSkills,
  pickLocalizedText,
  pickOptionalLocalizedText,
  toParagraphs,
  toPublicTeamCard,
  toPublicTeamProfile,
  type PublicTeamCard,
  type PublicTeamMemberProfile,
} from "@/lib/team/localize";
import {
  buildTeamIndexMetadata,
  buildTeamMemberMetadata,
  teamBreadcrumbJsonLd,
  teamDirectoryItemListJsonLd,
  teamMemberJsonLd,
} from "@/lib/team/seo";

const BASE = siteConfig.url;

function card(overrides: Partial<PublicTeamCard> = {}): PublicTeamCard {
  return {
    id: "m1",
    slug: "amina-nkeng",
    displayName: "Amina Nkeng",
    professionalTitle: "Product Designer",
    shortBio: "Designs clear digital products for growing teams.",
    profileImageUrl: "https://res.cloudinary.com/demo/image/upload/v1/amina.jpg",
    profileImageAlt: "Amina Nkeng",
    isFeatured: true,
    isFounder: false,
    department: { name: "Design", slug: "design" },
    skills: [
      { name: "Figma", slug: "figma", category: "Design", isFeatured: true, proficiencyLevel: "Expert" },
    ],
    availability: "Available for new projects",
    ...overrides,
  };
}

function profile(overrides: Partial<PublicTeamMemberProfile> = {}): PublicTeamMemberProfile {
  return {
    ...card(),
    coverImageUrl: "https://res.cloudinary.com/demo/image/upload/v1/cover.jpg",
    coverImageAlt: "Studio cover",
    location: "Douala",
    country: "Cameroon",
    yearsOfExperience: 6,
    biography: "A longer biography.\n\nSecond paragraph.",
    philosophy: "Clarity first.",
    experiences: [
      {
        id: "e1",
        organization: "Acme",
        position: "Senior Product Designer",
        description: "Led product design.",
        location: "Douala",
        startDate: "2022-01-01T00:00:00.000Z",
        endDate: null,
        isCurrent: true,
      },
    ],
    educations: [
      {
        id: "ed1",
        institution: "University of Douala",
        qualification: "BSc Computer Science",
        fieldOfStudy: "Computer Science",
        description: null,
        startDate: "2016-09-01T00:00:00.000Z",
        endDate: "2019-06-01T00:00:00.000Z",
        credentialUrl: "https://example.com/credential",
      },
    ],
    certifications: [
      {
        id: "c1",
        name: "Certified Product Designer",
        issuingOrganization: "Example Institute",
        issueDate: "2024-01-01T00:00:00.000Z",
        expiryDate: null,
        credentialId: "CERT-123",
        credentialUrl: "https://example.com/cert",
        description: null,
      },
    ],
    portfolioItems: [
      {
        id: "p1",
        slug: "brand-system",
        title: "Brand system",
        description: "A complete brand identity system.",
        role: "Lead designer",
        projectUrl: "https://example.com/project",
        repositoryUrl: "https://github.com/example/repo",
        coverImageUrl: "https://res.cloudinary.com/demo/image/upload/v1/p1.jpg",
        coverImageAlt: "Brand system cover",
        galleryImages: [{ url: "https://res.cloudinary.com/demo/image/upload/v1/g1.jpg", alt: "Gallery 1" }],
        technologies: ["Figma", "Next.js"],
        completionDate: "2025-03-01T00:00:00.000Z",
        isFeatured: true,
        caseStudies: [{ slug: "digital-transformation", title: "Digital transformation" }],
      },
    ],
    socialLinks: [
      {
        id: "s1",
        platform: "LINKEDIN",
        label: "LinkedIn",
        url: "https://www.linkedin.com/in/amina-nkeng",
      },
    ],
    ...overrides,
  };
}

function rawCardRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "m1",
    slug: "amina-nkeng",
    displayName: "Amina Nkeng",
    professionalTitleEn: "Product Designer",
    professionalTitleFr: "Designer produit",
    shortBioEn: "Designs clear digital products.",
    shortBioFr: "Conçoit des produits numériques clairs.",
    profileImageUrl: "https://res.cloudinary.com/demo/image/upload/v1/amina.jpg",
    profileImageAlt: null,
    isFeatured: true,
    isFounder: false,
    availabilityStatus: "LIMITED_AVAILABILITY" as const,
    department: { nameEn: "Design", nameFr: "Design", slug: "design", isActive: true },
    skills: [
      {
        isFeatured: true,
        proficiencyLevel: "Expert",
        skill: { name: "Figma", slug: "figma", category: "Design" },
      },
      {
        isFeatured: false,
        proficiencyLevel: null,
        skill: { name: "", slug: "empty", category: null },
      },
    ],
    ...overrides,
  };
}

function rawFullRow(overrides: Record<string, unknown> = {}) {
  return {
    ...rawCardRow(),
    coverImageUrl: "javascript:alert(1)",
    coverImageAlt: null,
    location: " Douala ",
    country: "Cameroon",
    yearsOfExperience: 6,
    biographyEn: "English biography.",
    biographyFr: null,
    philosophyEn: null,
    philosophyFr: "La clarté avant tout.",
    experiences: [
      {
        id: "e1",
        organization: "Acme",
        positionEn: "Senior Product Designer",
        positionFr: null,
        descriptionEn: "Led product design.",
        descriptionFr: null,
        location: "Douala",
        startDate: new Date("2022-01-01T00:00:00.000Z"),
        endDate: null,
        isCurrent: true,
      },
    ],
    educations: [
      {
        id: "ed1",
        institution: "University of Douala",
        qualificationEn: "BSc Computer Science",
        qualificationFr: null,
        fieldOfStudy: "Computer Science",
        descriptionEn: null,
        descriptionFr: null,
        startDate: new Date("2016-09-01T00:00:00.000Z"),
        endDate: new Date("2019-06-01T00:00:00.000Z"),
        credentialUrl: "javascript:alert(1)",
      },
    ],
    certifications: [
      {
        id: "c1",
        name: "Certified Product Designer",
        issuingOrganization: "Example Institute",
        issueDate: new Date("2024-01-01T00:00:00.000Z"),
        expiryDate: null,
        credentialId: " CERT-123 ",
        credentialUrl: "http://insecure.example.com/cert",
        description: null,
      },
    ],
    portfolioItems: [
      {
        id: "p1",
        slug: "brand-system",
        titleEn: "Brand system",
        titleFr: null,
        descriptionEn: "A complete brand identity system.",
        descriptionFr: null,
        roleEn: "Lead designer",
        roleFr: null,
        projectUrl: "http://insecure.example.com/project",
        repositoryUrl: "https://github.com/example/repo",
        coverImageUrl: "/images/team/p1.jpg",
        coverImageAlt: null,
        galleryImages: [
          { url: "https://res.cloudinary.com/demo/image/upload/v1/g1.jpg", alt: " Gallery 1 " },
          { url: "/images/team/g2.jpg", alt: null },
          { url: "http://insecure.example.com/g3.jpg", alt: "Rejected" },
          { url: "javascript:alert(1)", alt: "Rejected" },
          "not-an-object",
          null,
        ],
        technologies: ["Figma", "", "Next.js"],
        completionDate: new Date("2025-03-01T00:00:00.000Z"),
        isFeatured: true,
        caseStudies: [
          { caseStudy: { slug: "published-case", title: "Published case", published: true } },
          { caseStudy: { slug: "hidden-case", title: "Hidden case", published: false } },
        ],
      },
    ],
    socialLinks: [
      { id: "s1", platform: "LINKEDIN", label: " LinkedIn ", url: "https://www.linkedin.com/in/amina" },
      { id: "s2", platform: "GITHUB", label: null, url: "http://github.com/amina" },
      { id: "s3", platform: "OTHER", label: "Bad", url: "javascript:alert(1)" },
    ],
    ...overrides,
  };
}

function collectKeys(value: unknown, prefix = ""): string[] {
  if (Array.isArray(value)) return [prefix];
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
      collectKeys(child, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [prefix];
}

function collectLeaves(value: unknown, prefix = ""): Array<[string, unknown]> {
  if (Array.isArray(value)) return [[prefix, value]];
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
      collectLeaves(child, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [[prefix, value]];
}

describe("team metadata", () => {
  it("builds localized index metadata with canonical and hreflang URLs", () => {
    for (const locale of ["en", "fr"] as const) {
      const metadata = buildTeamIndexMetadata(locale);
      const copy = teamCopy[locale];
      expect(metadata.title).toBe(fitTitle(copy.meta.title));
      expect(metadata.description).toBe(fitDescription(copy.meta.description));
      expect(metadata.alternates?.canonical).toBe(`${BASE}/${locale}/team`);
      expect(metadata.alternates?.languages).toEqual({
        "en-US": `${BASE}/en/team`,
        "fr-FR": `${BASE}/fr/team`,
        "x-default": `${BASE}/en/team`,
      });
      expect(metadata.robots).toEqual({ index: true, follow: true });
      const openGraph = metadata.openGraph as { url?: string; locale?: string; type?: string };
      expect(openGraph.url).toBe(`${BASE}/${locale}/team`);
      expect(openGraph.locale).toBe(locale === "fr" ? "fr_FR" : "en_US");
      expect(openGraph.type).toBe("website");
    }
  });

  it("builds member metadata with fallbacks and SEO overrides", () => {
    const fallback = buildTeamMemberMetadata("en", {
      slug: "amina-nkeng",
      displayName: "Amina Nkeng",
      professionalTitle: "Product Designer",
      shortBio: "Designs clear digital products for growing teams.",
      seoTitle: null,
      seoDescription: null,
      profileImageUrl: null,
    });
    expect(fallback.title).toBe(
      fitTitle("Amina Nkeng — Product Designer | teChia Digital Solutions"),
    );
    expect(fallback.description).toBe(
      fitDescription("Designs clear digital products for growing teams."),
    );
    expect(fallback.alternates?.canonical).toBe(`${BASE}/en/team/amina-nkeng`);
    expect(fallback.alternates?.languages).toEqual({
      "en-US": `${BASE}/en/team/amina-nkeng`,
      "fr-FR": `${BASE}/fr/team/amina-nkeng`,
      "x-default": `${BASE}/en/team/amina-nkeng`,
    });
    const openGraph = fallback.openGraph as {
      type?: string;
      images?: Array<{ url: string; alt?: string }>;
    };
    expect(openGraph.type).toBe("profile");
    expect(openGraph.images?.[0]?.url).toBe("/og/og-default.svg");

    const overridden = buildTeamMemberMetadata("fr", {
      slug: "amina-nkeng",
      displayName: "Amina Nkeng",
      professionalTitle: "Designer produit",
      shortBio: "Conçoit des produits numériques clairs.",
      seoTitle: "Amina Nkeng, designer produit à Douala",
      seoDescription: "Découvrez le parcours et les réalisations d’Amina Nkeng.",
      profileImageUrl: "https://res.cloudinary.com/demo/image/upload/v1/amina.jpg",
    });
    expect(overridden.title).toBe(fitTitle("Amina Nkeng, designer produit à Douala"));
    expect(overridden.description).toBe(
      fitDescription("Découvrez le parcours et les réalisations d’Amina Nkeng."),
    );
    expect(overridden.alternates?.canonical).toBe(`${BASE}/fr/team/amina-nkeng`);
    const frOpenGraph = overridden.openGraph as {
      locale?: string;
      images?: Array<{ url: string; alt?: string }>;
    };
    expect(frOpenGraph.locale).toBe("fr_FR");
    expect(frOpenGraph.images?.[0]).toEqual({
      url: "https://res.cloudinary.com/demo/image/upload/v1/amina.jpg",
      alt: "Amina Nkeng",
    });

    const emptyBio = buildTeamMemberMetadata("en", {
      slug: "amina-nkeng",
      displayName: "Amina Nkeng",
      professionalTitle: "Product Designer",
      shortBio: "   ",
      seoTitle: "",
      seoDescription: "",
      profileImageUrl: null,
    });
    expect(emptyBio.description).toBe(
      fitDescription(teamCopy.en.profile.seoFallbackDescription),
    );
  });
});

describe("team structured data", () => {
  it("keeps locale prefixes in breadcrumb URLs and leaves home at the root", () => {
    const breadcrumb = teamBreadcrumbJsonLd("fr", [
      { name: "Accueil", path: "/" },
      { name: "Équipe", path: "/fr/team" },
      { name: "Amina Nkeng", path: "/fr/team/amina-nkeng" },
    ]);
    expect(breadcrumb["@type"]).toBe("BreadcrumbList");
    expect(breadcrumb.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Accueil", item: `${BASE}/` },
      { "@type": "ListItem", position: 2, name: "Équipe", item: `${BASE}/fr/team` },
      {
        "@type": "ListItem",
        position: 3,
        name: "Amina Nkeng",
        item: `${BASE}/fr/team/amina-nkeng`,
      },
    ]);

    const unprefixed = teamBreadcrumbJsonLd("en", [{ name: "Team", path: "/team" }]);
    expect(unprefixed.itemListElement[0]?.item).toBe(`${BASE}/en/team`);
  });

  it("lists published directory members in order", () => {
    const itemList = teamDirectoryItemListJsonLd("en", [
      card(),
      card({ id: "m2", slug: "bruno-talla", displayName: "Bruno Talla" }),
    ]);
    expect(itemList["@type"]).toBe("ItemList");
    expect(itemList.name).toBe(teamCopy.en.directory.title);
    expect(itemList.numberOfItems).toBe(2);
    expect(itemList.itemListElement).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        url: `${BASE}/en/team/amina-nkeng`,
        name: "Amina Nkeng",
      },
      {
        "@type": "ListItem",
        position: 2,
        url: `${BASE}/en/team/bruno-talla`,
        name: "Bruno Talla",
      },
    ]);
  });

  it("builds Person and ProfilePage JSON-LD for a complete profile", () => {
    const [person, profilePage] = teamMemberJsonLd("fr", profile());
    expect(person).toMatchObject({
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": `${BASE}/fr/team/amina-nkeng#person`,
      name: "Amina Nkeng",
      jobTitle: "Product Designer",
      description: "Designs clear digital products for growing teams.",
      url: `${BASE}/fr/team/amina-nkeng`,
      image: "https://res.cloudinary.com/demo/image/upload/v1/amina.jpg",
      worksFor: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Douala",
        addressCountry: "Cameroon",
      },
      knowsAbout: ["Figma"],
      sameAs: ["https://www.linkedin.com/in/amina-nkeng"],
      alumniOf: [{ "@type": "EducationalOrganization", name: "University of Douala" }],
    });
    expect(person).toMatchObject({
      hasCredential: [
        {
          "@type": "EducationalOccupationalCredential",
          name: "Certified Product Designer",
          credentialCategory: "certification",
          recognizedBy: { "@type": "Organization", name: "Example Institute" },
          url: "https://example.com/cert",
        },
      ],
    });
    expect(profilePage).toEqual({
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      "@id": `${BASE}/fr/team/amina-nkeng#profile`,
      url: `${BASE}/fr/team/amina-nkeng`,
      name: "Amina Nkeng",
      description: "Designs clear digital products for growing teams.",
      inLanguage: "fr",
      isPartOf: { "@type": "WebSite", name: siteConfig.name, url: siteConfig.url },
      mainEntity: { "@id": `${BASE}/fr/team/amina-nkeng#person` },
    });
  });

  it("omits optional Person properties when the profile has no data", () => {
    const [person] = teamMemberJsonLd(
      "en",
      profile({
        profileImageUrl: null,
        location: null,
        country: null,
        skills: [],
        socialLinks: [],
        educations: [],
        certifications: [],
      }),
    );
    expect(person).not.toHaveProperty("image");
    expect(person).not.toHaveProperty("address");
    expect(person).not.toHaveProperty("knowsAbout");
    expect(person).not.toHaveProperty("sameAs");
    expect(person).not.toHaveProperty("alumniOf");
    expect(person).not.toHaveProperty("hasCredential");
  });
});

describe("team localization and public mapping", () => {
  it("falls back between English and French without fabricating text", () => {
    expect(pickLocalizedText("fr", "English", "Français")).toBe("Français");
    expect(pickLocalizedText("fr", "English", null)).toBe("English");
    expect(pickLocalizedText("fr", "English", "   ")).toBe("English");
    expect(pickLocalizedText("en", null, "Français")).toBe("Français");
    expect(pickLocalizedText("en", "English", "Français")).toBe("English");
    expect(pickLocalizedText("en", "   ", "  ")).toBe("");
    expect(pickOptionalLocalizedText("en", "", null)).toBeNull();
    expect(pickOptionalLocalizedText("fr", "English", null)).toBe("English");
  });

  it("maps cards and hides inactive departments, unsafe images and undisclosed availability", () => {
    const frCard = toPublicTeamCard("fr", rawCardRow());
    expect(frCard).toMatchObject({
      displayName: "Amina Nkeng",
      professionalTitle: "Designer produit",
      shortBio: "Conçoit des produits numériques clairs.",
      profileImageAlt: "Amina Nkeng",
      department: { name: "Design", slug: "design" },
      availability: "Disponibilité limitée",
    });
    expect(frCard.skills).toEqual([
      { name: "Figma", slug: "figma", category: "Design", isFeatured: true, proficiencyLevel: "Expert" },
    ]);

    const hidden = toPublicTeamCard(
      "en",
      rawCardRow({
        department: { nameEn: "Design", nameFr: "Design", slug: "design", isActive: false },
        availabilityStatus: "NOT_DISCLOSED",
        profileImageUrl: "javascript:alert(1)",
        professionalTitleFr: null,
      }),
    );
    expect(hidden.department).toBeNull();
    expect(hidden.availability).toBeNull();
    expect(hidden.profileImageUrl).toBeNull();
    expect(hidden.professionalTitle).toBe("Product Designer");

    const fallbackFr = toPublicTeamCard("fr", rawCardRow({ professionalTitleFr: null, shortBioFr: null }));
    expect(fallbackFr.professionalTitle).toBe("Product Designer");
    expect(fallbackFr.shortBio).toBe("Designs clear digital products.");
  });

  it("maps full profiles while filtering unsafe links, images and unpublished case studies", () => {
    const mapped = toPublicTeamProfile("fr", rawFullRow());
    expect(mapped.coverImageUrl).toBeNull();
    expect(mapped.coverImageAlt).toBe("Amina Nkeng cover image");
    expect(mapped.location).toBe("Douala");
    expect(mapped.biography).toBe("English biography.");
    expect(mapped.philosophy).toBe("La clarté avant tout.");
    expect(mapped.experiences[0]).toMatchObject({
      position: "Senior Product Designer",
      description: "Led product design.",
      startDate: "2022-01-01T00:00:00.000Z",
      isCurrent: true,
    });
    expect(mapped.educations[0]).toMatchObject({
      qualification: "BSc Computer Science",
      credentialUrl: null,
      startDate: "2016-09-01T00:00:00.000Z",
    });
    expect(mapped.certifications[0]).toMatchObject({
      credentialId: "CERT-123",
      credentialUrl: null,
    });

    const item = mapped.portfolioItems[0];
    expect(item).toMatchObject({
      title: "Brand system",
      role: "Lead designer",
      projectUrl: null,
      repositoryUrl: "https://github.com/example/repo",
      coverImageUrl: "/images/team/p1.jpg",
      coverImageAlt: "Brand system",
      technologies: ["Figma", "Next.js"],
      completionDate: "2025-03-01T00:00:00.000Z",
    });
    expect(item.galleryImages).toEqual([
      { url: "https://res.cloudinary.com/demo/image/upload/v1/g1.jpg", alt: "Gallery 1" },
      { url: "/images/team/g2.jpg", alt: "" },
    ]);
    expect(item.caseStudies).toEqual([
      { slug: "published-case", title: "Published case" },
    ]);

    expect(mapped.socialLinks).toEqual([
      {
        id: "s1",
        platform: "LINKEDIN",
        label: "LinkedIn",
        url: "https://www.linkedin.com/in/amina",
      },
    ]);

    const english = toPublicTeamProfile("en", rawFullRow());
    expect(english.philosophy).toBe("La clarté avant tout.");
    expect(english.portfolioItems[0]?.role).toBe("Lead designer");
  });

  it("orders featured skills first and splits plain-text paragraphs", () => {
    const skills = [
      { name: "A", slug: "a", category: null, isFeatured: false, proficiencyLevel: null },
      { name: "B", slug: "b", category: null, isFeatured: true, proficiencyLevel: null },
      { name: "C", slug: "c", category: null, isFeatured: false, proficiencyLevel: null },
      { name: "D", slug: "d", category: null, isFeatured: true, proficiencyLevel: null },
    ];
    expect(highlightSkills(skills, 3).map((skill) => skill.name)).toEqual(["B", "D", "A"]);
    expect(toParagraphs(" First paragraph.\r\n\r\nSecond paragraph.\n\n\n")).toEqual([
      "First paragraph.",
      "Second paragraph.",
    ]);
    expect(toParagraphs(null)).toEqual([]);
  });
});

describe("team copy parity", () => {
  it("keeps identical English and French copy structures with no empty values", () => {
    expect(collectKeys(teamCopy.fr).sort()).toEqual(collectKeys(teamCopy.en).sort());
    for (const locale of ["en", "fr"] as const) {
      for (const [key, value] of collectLeaves(teamCopy[locale])) {
        if (typeof value === "string") {
          expect(value.trim(), `${locale}.${key}`).not.toBe("");
        } else if (Array.isArray(value)) {
          expect(value.length, `${locale}.${key}`).toBeGreaterThan(0);
          for (const entry of value) {
            expect(typeof entry).toBe("string");
            expect(String(entry).trim()).not.toBe("");
          }
        }
      }
    }
  });
});
