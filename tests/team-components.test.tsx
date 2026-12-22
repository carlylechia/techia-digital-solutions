import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type {
  PublicTeamCard,
  PublicTeamMemberProfile,
} from "@/lib/team/localize";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children?: React.ReactNode;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={props.src} alt={props.alt} className={props.className} />
  ),
}));

import {
  TeamLocationBadge,
  TeamMemberCard,
  TeamMemberCardSkeleton,
} from "@/components/team/team-member-card";
import { TeamDirectory } from "@/components/team/team-directory";
import { TeamPortfolioGallery } from "@/components/team/team-portfolio-gallery";
import { TeamProfile } from "@/components/team/team-profile";
import { TeamImage } from "@/components/team/team-image";

const CLOUDINARY_IMAGE =
  "https://res.cloudinary.com/demo/image/upload/v1/techia/team/portrait/amina.jpg";

function card(overrides: Partial<PublicTeamCard> = {}): PublicTeamCard {
  return {
    id: "member-1",
    slug: "amina-nkeng",
    displayName: "Amina Nkeng",
    professionalTitle: "Product Designer",
    shortBio: "Designs clear digital products for growing teams.",
    profileImageUrl: CLOUDINARY_IMAGE,
    profileImageAlt: "Amina Nkeng portrait",
    isFeatured: true,
    isFounder: true,
    department: { name: "Design", slug: "design" },
    skills: [
      { name: "Figma", slug: "figma", category: "Design", isFeatured: true, proficiencyLevel: "Expert" },
      { name: "Prototyping", slug: "prototyping", category: "Design", isFeatured: true, proficiencyLevel: null },
      { name: "Research", slug: "research", category: "Design", isFeatured: false, proficiencyLevel: null },
      { name: "Writing", slug: "writing", category: "Content", isFeatured: false, proficiencyLevel: null },
    ],
    availability: "Available for new projects",
    ...overrides,
  };
}

function fullProfile(overrides: Partial<PublicTeamMemberProfile> = {}): PublicTeamMemberProfile {
  return {
    ...card(),
    coverImageUrl: "https://res.cloudinary.com/demo/image/upload/v1/techia/team/cover/amina.jpg",
    coverImageAlt: "Amina Nkeng cover",
    location: "Douala",
    country: "Cameroon",
    yearsOfExperience: 6,
    biography: "A longer biography paragraph.\n\nA second biography paragraph.",
    philosophy: "Clarity first, always.",
    experiences: [
      {
        id: "exp-1",
        organization: "Acme Studio",
        position: "Senior Product Designer",
        description: "Led product design for client platforms.",
        location: "Douala",
        startDate: "2022-01-01T00:00:00.000Z",
        endDate: null,
        isCurrent: true,
      },
    ],
    educations: [
      {
        id: "edu-1",
        institution: "University of Douala",
        qualification: "BSc Computer Science",
        fieldOfStudy: "Computer Science",
        description: "Graduated with honours.",
        startDate: "2016-09-01T00:00:00.000Z",
        endDate: "2019-06-01T00:00:00.000Z",
        credentialUrl: "https://example.com/credential",
      },
    ],
    certifications: [
      {
        id: "cert-1",
        name: "Certified Product Designer",
        issuingOrganization: "Example Institute",
        issueDate: "2024-01-01T00:00:00.000Z",
        expiryDate: null,
        credentialId: "CERT-123",
        credentialUrl: "https://example.com/cert",
        description: "Advanced product design certification.",
      },
    ],
    portfolioItems: [
      {
        id: "portfolio-1",
        slug: "brand-system",
        title: "Brand system",
        description: "A complete brand identity system for a growing team.",
        role: "Lead designer",
        projectUrl: "https://example.com/project",
        repositoryUrl: "https://github.com/example/repo",
        coverImageUrl: CLOUDINARY_IMAGE,
        coverImageAlt: "Brand system cover",
        galleryImages: [
          {
            url: "https://res.cloudinary.com/demo/image/upload/v1/techia/team/gallery/g1.jpg",
            alt: "Gallery 1",
          },
          {
            url: "https://res.cloudinary.com/demo/image/upload/v1/techia/team/gallery/g2.jpg",
            alt: "Gallery 2",
          },
        ],
        technologies: ["Figma", "Next.js"],
        completionDate: "2025-03-01T00:00:00.000Z",
        isFeatured: true,
        caseStudies: [{ slug: "digital-transformation", title: "Digital transformation" }],
      },
    ],
    socialLinks: [
      {
        id: "social-1",
        platform: "LINKEDIN",
        label: "LinkedIn",
        url: "https://www.linkedin.com/in/amina-nkeng",
      },
      {
        id: "social-2",
        platform: "GITHUB",
        label: "GitHub",
        url: "https://github.com/amina-nkeng",
      },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  cleanup();
});

describe("team member card", () => {
  it("renders badges, featured skills, availability and profile links", () => {
    const { container } = render(<TeamMemberCard locale="en" member={card()} />);
    expect(screen.getByRole("heading", { name: "Amina Nkeng" })).toBeTruthy();
    expect(screen.getByText("Product Designer")).toBeTruthy();
    expect(screen.getByText("Founder")).toBeTruthy();
    expect(screen.getByText("Featured")).toBeTruthy();
    expect(screen.getByText("Design")).toBeTruthy();
    expect(screen.getByText("Available for new projects")).toBeTruthy();
    expect(screen.getByRole("link", { name: /View profile/ }).getAttribute("href")).toBe(
      "/en/team/amina-nkeng",
    );
    expect(screen.getByRole("link", { name: "Amina Nkeng" }).getAttribute("href")).toBe(
      "/en/team/amina-nkeng",
    );

    const skillBadges = Array.from(
      screen.getByLabelText("Focus areas").querySelectorAll("span"),
    ).map((node) => node.textContent);
    expect(skillBadges).toEqual(["Figma", "Prototyping", "Research"]);
    expect(container.innerHTML).not.toContain("relationshipType");
  });

  it("renders initials when there is no photo and a fallback when there are no skills", () => {
    render(
      <TeamMemberCard
        locale="en"
        member={card({
          profileImageUrl: null,
          skills: [],
          availability: null,
          isFounder: false,
          isFeatured: false,
          department: null,
        })}
      />,
    );
    expect(screen.getByText("AN")).toBeTruthy();
    expect(screen.getByText("Multidisciplinary professional")).toBeTruthy();
    expect(screen.queryByText("Founder")).toBeNull();
    expect(screen.queryByText("Featured")).toBeNull();
    expect(screen.queryByText("Available for new projects")).toBeNull();
  });

  it("hides the bio in compact mode and localizes French labels", () => {
    render(<TeamMemberCard locale="fr" member={card()} compact />);
    expect(screen.queryByText("Designs clear digital products for growing teams.")).toBeNull();
    expect(screen.getByText("Fondateur")).toBeTruthy();
    expect(screen.getByText("À la une")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Voir le profil/ }).getAttribute("href")).toBe(
      "/fr/team/amina-nkeng",
    );
  });

  it("renders the skeleton and optional location badge", () => {
    const skeleton = render(<TeamMemberCardSkeleton />);
    expect(skeleton.container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
    skeleton.unmount();

    const empty = render(<TeamLocationBadge location={null} />);
    expect(empty.container.firstChild).toBeNull();
    empty.unmount();

    render(<TeamLocationBadge location="Douala" />);
    expect(screen.getByText("Douala")).toBeTruthy();
  });
});

describe("team directory", () => {
  const members = [
    card(),
    card({
      id: "member-2",
      slug: "bruno-talla",
      displayName: "Bruno Talla",
      professionalTitle: "Frontend Engineer",
      department: { name: "Engineering", slug: "engineering" },
      isFounder: false,
      isFeatured: false,
      skills: [],
    }),
  ];
  const departments = [
    { slug: "design", name: "Design", count: 1 },
    { slug: "engineering", name: "Engineering", count: 1 },
    { slug: "marketing", name: "Marketing", count: 0 },
  ];

  it("shows counts and filters members by department", () => {
    render(<TeamDirectory locale="en" members={members} departments={departments} />);
    expect(screen.getByText("2 professionals")).toBeTruthy();
    expect(screen.getByRole("button", { name: /All professionals/ }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByRole("heading", { name: "Amina Nkeng" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Bruno Talla" })).toBeTruthy();

    const designButton = screen.getByRole("button", { name: /Design/ });
    fireEvent.click(designButton);
    expect(designButton.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("1 professional")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Amina Nkeng" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Bruno Talla" })).toBeNull();
  });

  it("shows an empty filtered state with a reset action", () => {
    render(<TeamDirectory locale="en" members={members} departments={departments} />);
    fireEvent.click(screen.getByRole("button", { name: /Marketing/ }));
    expect(screen.getByText("No professionals in this department yet")).toBeTruthy();
    expect(screen.getByText("0 professionals")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "View all professionals" }));
    expect(screen.getByText("2 professionals")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Bruno Talla" })).toBeTruthy();
  });

  it("shows the directory empty state with an inquiry call to action", () => {
    render(<TeamDirectory locale="fr" members={[]} departments={[]} />);
    expect(screen.getByText("Aucun professionnel publié pour le moment")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Démarrer un projet" }).getAttribute("href")).toBe(
      "/start-project",
    );
  });
});

describe("team portfolio gallery", () => {
  const images = [
    {
      url: "https://res.cloudinary.com/demo/image/upload/v1/techia/team/gallery/g1.jpg",
      alt: "Gallery 1",
    },
    {
      url: "https://res.cloudinary.com/demo/image/upload/v1/techia/team/gallery/g2.jpg",
      alt: "Gallery 2",
    },
  ];

  it("mounts gallery images only after the visitor expands it", () => {
    render(<TeamPortfolioGallery images={images} label="Project gallery" title="Brand system" />);
    const toggle = screen.getByRole("button", { name: /Project gallery \(2\)/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("img")).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getAllByRole("img")).toHaveLength(2);
    expect(screen.getByAltText("Gallery 1")).toBeTruthy();
    expect(screen.getByText("Gallery 2")).toBeTruthy();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("renders nothing when there are no images", () => {
    const { container } = render(
      <TeamPortfolioGallery images={[]} label="Project gallery" title="Brand system" />,
    );
    expect(container.firstChild).toBeNull();
  });
});

describe("team profile", () => {
  it("renders the full bilingual profile with attributed CTAs and safe external links", () => {
    const { container } = render(
      <TeamProfile
        locale="en"
        profile={fullProfile()}
        related={[
          card({
            id: "related-1",
            slug: "bruno-talla",
            displayName: "Bruno Talla",
            professionalTitle: "Frontend Engineer",
            isFounder: false,
            isFeatured: false,
            skills: [],
          }),
        ]}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Amina Nkeng" })).toBeTruthy();
    expect(screen.getAllByText("Product Designer").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Designs clear digital products for growing teams.").length).toBeGreaterThan(0);
    expect(screen.getByText("A longer biography paragraph.")).toBeTruthy();
    expect(screen.getByText("A second biography paragraph.")).toBeTruthy();
    expect(screen.getByText("Clarity first, always.")).toBeTruthy();

    const backLink = screen.getByRole("link", { name: "Back to the team" });
    expect(backLink.getAttribute("href")).toBe("/en/team");

    const ctaLinks = screen.getAllByRole("link", { name: "Start a Project" });
    expect(ctaLinks).toHaveLength(2);
    for (const link of ctaLinks) {
      expect(link.getAttribute("href")).toBe("/start-project?team=amina-nkeng");
    }
    expect(screen.getByText(/Your inquiry will be attributed to this professional/)).toBeTruthy();

    const linkedIn = screen.getByRole("link", { name: "LinkedIn" });
    expect(linkedIn.getAttribute("href")).toBe("https://www.linkedin.com/in/amina-nkeng");
    expect(linkedIn.getAttribute("target")).toBe("_blank");
    expect(linkedIn.getAttribute("rel")).toBe("noopener noreferrer nofollow");
    expect(screen.getByRole("link", { name: "GitHub" }).getAttribute("rel")).toBe(
      "noopener noreferrer nofollow",
    );

    expect(screen.getByText("Senior Product Designer")).toBeTruthy();
    expect(screen.getByText("Acme Studio")).toBeTruthy();
    expect(screen.getByText("Jan 2022 – Present")).toBeTruthy();
    expect(screen.getByText("BSc Computer Science")).toBeTruthy();
    expect(screen.getByText("University of Douala")).toBeTruthy();
    expect(screen.getByText("Certified Product Designer")).toBeTruthy();
    expect(screen.getByText("CERT-123")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: /Verify credential/ })).toHaveLength(2);

    expect(screen.getByText("Brand system")).toBeTruthy();
    expect(screen.getByText(/Contribution: Lead designer/)).toBeTruthy();
    expect(screen.getByText("Completed Mar 2025")).toBeTruthy();
    expect(screen.getAllByText("Figma").length).toBeGreaterThan(0);
    expect(screen.getByText("Next.js")).toBeTruthy();

    const projectLink = screen.getByRole("link", { name: "View project" });
    expect(projectLink.getAttribute("href")).toBe("https://example.com/project");
    expect(projectLink.getAttribute("target")).toBe("_blank");
    expect(projectLink.getAttribute("rel")).toBe("noopener noreferrer nofollow");
    expect(screen.getByRole("link", { name: /View repository/ }).getAttribute("rel")).toBe(
      "noopener noreferrer nofollow",
    );
    const caseStudyLink = screen.getByRole("link", {
      name: /Related case study: Digital transformation/,
    });
    expect(caseStudyLink.getAttribute("href")).toBe("/portfolio/digital-transformation");

    expect(screen.getByText("Primary focus")).toBeTruthy();
    expect(screen.getAllByText("6 years of experience").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Douala, Cameroon").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "More specialists from the team" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Bruno Talla" })).toBeTruthy();

    // Gallery images stay unmounted until expanded.
    expect(screen.queryByAltText("Gallery 1")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Project gallery \(2\)/ }));
    expect(screen.getByAltText("Gallery 1")).toBeTruthy();

    expect(container.textContent).not.toContain("FREELANCE");
    expect(container.textContent).not.toContain("private@example.com");
    expect(container.innerHTML).not.toContain("relationshipType");
    expect(container.innerHTML).not.toContain("profileImagePublicId");
  });

  it("renders French labels, falls back to the general skill group and hides back link when asked", () => {
    render(
      <TeamProfile
        locale="fr"
        showBackLink={false}
        profile={fullProfile({
          professionalTitle: "Designer produit",
          shortBio: "Conçoit des produits numériques clairs.",
          availability: "Disponible pour de nouveaux projets",
          philosophy: null,
          certifications: [],
          socialLinks: [],
          portfolioItems: [],
          skills: [
            { name: "Figma", slug: "figma", category: null, isFeatured: true, proficiencyLevel: null },
          ],
        })}
      />,
    );
    expect(screen.queryByRole("link", { name: "Retour à l’équipe" })).toBeNull();
    expect(screen.getAllByRole("link", { name: "Démarrer un projet" })).toHaveLength(2);
    for (const link of screen.getAllByRole("link", { name: "Démarrer un projet" })) {
      expect(link.getAttribute("href")).toBe("/start-project?team=amina-nkeng");
    }
    expect(screen.getByText("Général")).toBeTruthy();
    expect(screen.getByText(/Aujourd’hui/)).toBeTruthy();
    expect(screen.getByText("Des projets sélectionnés seront ajoutés prochainement.")).toBeTruthy();
    expect(screen.getAllByText("6 ans d’expérience").length).toBeGreaterThan(0);
    expect(screen.getByText(/Votre demande sera associée à ce professionnel/)).toBeTruthy();
  });

  it("omits the philosophy section when empty and shows the empty portfolio message", () => {
    render(
      <TeamProfile
        locale="en"
        profile={fullProfile({
          philosophy: null,
          portfolioItems: [],
          socialLinks: [],
        })}
      />,
    );
    expect(screen.queryByRole("heading", { name: "Professional philosophy" })).toBeNull();
    expect(screen.getByText("Selected projects will be added soon.")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Professional links" })).toBeNull();
  });
});

describe("team image rendering", () => {
  it("uses next/image for allowlisted hosts and relative paths", () => {
    const { rerender } = render(<TeamImage src={CLOUDINARY_IMAGE} alt="Portrait" />);
    const allowlisted = screen.getByAltText("Portrait");
    expect(allowlisted.getAttribute("loading")).toBeNull();

    rerender(<TeamImage src="/images/team/amina.jpg" alt="Local portrait" />);
    expect(screen.getByAltText("Local portrait").getAttribute("loading")).toBeNull();
  });

  it("falls back to a lazy plain image for other trusted https hosts", () => {
    const { rerender } = render(
      <TeamImage src="https://cdn.example.com/amina.jpg" alt="External portrait" />,
    );
    const external = screen.getByAltText("External portrait");
    expect(external.getAttribute("src")).toBe("https://cdn.example.com/amina.jpg");
    expect(external.getAttribute("loading")).toBe("lazy");

    rerender(
      <TeamImage src="https://cdn.example.com/amina.jpg" alt="External portrait" priority />,
    );
    expect(screen.getByAltText("External portrait").getAttribute("loading")).toBe("eager");
  });
});
