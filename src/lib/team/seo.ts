import type { Metadata } from "next";
import { siteConfig, type Locale } from "@/content/site";
import { fitDescription, fitTitle } from "@/lib/metadata-text";
import { teamCopy } from "./copy";
import { getTeamIndexPath, getTeamMemberPath } from "./constants";
import type { PublicTeamCard, PublicTeamMemberProfile } from "./localize";

function absolute(path: string) {
  return `${siteConfig.url}${path}`;
}

function languageAlternates(locale: Locale, pathFor: (locale: Locale) => string) {
  return {
    "en-US": absolute(pathFor("en")),
    "fr-FR": absolute(pathFor("fr")),
    "x-default": absolute(pathFor("en")),
  };
}

export function buildTeamIndexMetadata(locale: Locale): Metadata {
  const copy = teamCopy[locale];
  const title = fitTitle(copy.meta.title);
  const description = fitDescription(copy.meta.description);
  const canonical = absolute(getTeamIndexPath(locale));
  return {
    metadataBase: new URL(siteConfig.url),
    title,
    description,
    alternates: {
      canonical,
      languages: languageAlternates(locale, (target) => getTeamIndexPath(target)),
    },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: siteConfig.name,
      locale: locale === "fr" ? "fr_FR" : "en_US",
      type: "website",
      images: [{ url: "/og/og-default.png", width: 1200, height: 630, alt: siteConfig.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og/og-default.png"],
    },
  };
}

export type TeamSeoMemberInput = {
  slug: string;
  displayName: string;
  professionalTitle: string;
  shortBio: string;
  seoTitle: string | null;
  seoDescription: string | null;
  profileImageUrl: string | null;
};

export function buildTeamMemberMetadata(locale: Locale, member: TeamSeoMemberInput): Metadata {
  const copy = teamCopy[locale];
  const title = fitTitle(member.seoTitle?.trim() || `${member.displayName} — ${member.professionalTitle} | ${siteConfig.name}`);
  const description = fitDescription(
    member.seoDescription?.trim() || member.shortBio?.trim() || copy.profile.seoFallbackDescription,
  );
  const canonical = absolute(getTeamMemberPath(locale, member.slug));
  const image = member.profileImageUrl || "/og/og-default.png";
  return {
    metadataBase: new URL(siteConfig.url),
    title,
    description,
    alternates: {
      canonical,
      languages: languageAlternates(locale, (target) => getTeamMemberPath(target, member.slug)),
    },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: siteConfig.name,
      locale: locale === "fr" ? "fr_FR" : "en_US",
      type: "profile",
      images: [{ url: image, alt: member.displayName }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export function teamBreadcrumbJsonLd(locale: Locale, items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      // Team URLs are crawlable with their locale prefix; do not delocalize
      // them like the language-neutral legacy routes. The home page stays at
      // the site root.
      item:
        item.path === "/"
          ? `${siteConfig.url}/`
          : absolute(
              item.path.startsWith(`/${locale}`)
                ? item.path
                : `/${locale}${item.path.startsWith("/") ? item.path : `/${item.path}`}`,
            ),
    })),
  };
}

export function teamDirectoryItemListJsonLd(locale: Locale, members: PublicTeamCard[]) {
  const copy = teamCopy[locale];
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: copy.directory.title,
    description: copy.meta.description,
    numberOfItems: members.length,
    itemListElement: members.map((member, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absolute(getTeamMemberPath(locale, member.slug)),
      name: member.displayName,
    })),
  };
}

export function teamMemberJsonLd(locale: Locale, profile: PublicTeamMemberProfile) {
  const url = absolute(getTeamMemberPath(locale, profile.slug));
  const personId = `${url}#person`;
  const sameAs = profile.socialLinks.map((link) => link.url);
  const knowsAbout = profile.skills.map((skill) => skill.name);
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": personId,
    name: profile.displayName,
    jobTitle: profile.professionalTitle,
    description: profile.shortBio,
    url,
    ...(profile.profileImageUrl ? { image: profile.profileImageUrl } : {}),
    worksFor: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    ...(profile.location || profile.country
      ? {
          address: {
            "@type": "PostalAddress",
            ...(profile.location ? { addressLocality: profile.location } : {}),
            ...(profile.country ? { addressCountry: profile.country } : {}),
          },
        }
      : {}),
    ...(knowsAbout.length ? { knowsAbout } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(profile.educations.length
      ? {
          alumniOf: profile.educations.map((education) => ({
            "@type": "EducationalOrganization",
            name: education.institution,
          })),
        }
      : {}),
    ...(profile.certifications.length
      ? {
          hasCredential: profile.certifications.map((certification) => ({
            "@type": "EducationalOccupationalCredential",
            name: certification.name,
            credentialCategory: "certification",
            recognizedBy: {
              "@type": "Organization",
              name: certification.issuingOrganization,
            },
            ...(certification.credentialUrl ? { url: certification.credentialUrl } : {}),
          })),
        }
      : {}),
  };

  const profilePage = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${url}#profile`,
    url,
    name: profile.displayName,
    description: profile.shortBio,
    inLanguage: locale,
    isPartOf: { "@type": "WebSite", name: siteConfig.name, url: siteConfig.url },
    mainEntity: { "@id": personId },
  };

  return [person, profilePage];
}
