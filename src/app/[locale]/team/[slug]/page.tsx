import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/ui/json-ld";
import { TeamProfile } from "@/components/team/team-profile";
import { isLocale, siteConfig, type Locale } from "@/content/site";
import { teamCopy } from "@/lib/team/copy";
import {
  getTeamIndexPath,
  getTeamMemberPath,
} from "@/lib/team/constants";
import {
  pickOptionalLocalizedText,
  toPublicTeamCard,
  toPublicTeamProfile,
} from "@/lib/team/localize";
import { getPublicTeamMemberProfile } from "@/lib/team/queries";
import {
  buildTeamMemberMetadata,
  teamBreadcrumbJsonLd,
  teamMemberJsonLd,
} from "@/lib/team/seo";

export const revalidate = 300;
export const dynamicParams = true;

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";
  const data = await getPublicTeamMemberProfile(slug);
  if (!data) {
    const copy = teamCopy[locale];
    return {
      metadataBase: new URL(siteConfig.url),
      title: `${copy.profile.notFoundTitle} — ${siteConfig.name}`,
      description: copy.profile.notFoundBody,
      alternates: { canonical: `${siteConfig.url}${getTeamIndexPath(locale)}` },
      robots: { index: false, follow: false },
    };
  }

  const profile = toPublicTeamProfile(locale, data.member);
  return buildTeamMemberMetadata(locale, {
    slug: profile.slug,
    displayName: profile.displayName,
    professionalTitle: profile.professionalTitle,
    shortBio: profile.shortBio,
    seoTitle: pickOptionalLocalizedText(
      locale,
      data.member.seoTitleEn,
      data.member.seoTitleFr,
    ),
    seoDescription: pickOptionalLocalizedText(
      locale,
      data.member.seoDescriptionEn,
      data.member.seoDescriptionFr,
    ),
    profileImageUrl: profile.profileImageUrl,
  });
}

export default async function TeamMemberPage({
  params,
}: {
  params: Params;
}) {
  const { locale: rawLocale, slug } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const copy = teamCopy[locale];

  const data = await getPublicTeamMemberProfile(slug);
  if (!data) notFound();

  const profile = toPublicTeamProfile(locale, data.member);
  const related = data.related.map((member) => toPublicTeamCard(locale, member));
  const breadcrumb = teamBreadcrumbJsonLd(locale, [
    { name: copy.breadcrumbHome, path: "/" },
    { name: copy.breadcrumbTeam, path: getTeamIndexPath(locale) },
    {
      name: profile.displayName,
      path: getTeamMemberPath(locale, profile.slug),
    },
  ]);

  return (
    <main>
      <JsonLd data={breadcrumb} />
      {teamMemberJsonLd(locale, profile).map((schema, index) => (
        <JsonLd key={index} data={schema} />
      ))}
      <TeamProfile locale={locale} profile={profile} related={related} />
    </main>
  );
}
