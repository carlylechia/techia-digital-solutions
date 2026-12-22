import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { AnimatedGridBackground } from "@/components/site/animated-grid-background";
import { JsonLd } from "@/components/ui/json-ld";
import { PremiumPageCta } from "@/components/ui/premium-page-cta";
import { TeamDirectory } from "@/components/team/team-directory";
import { TeamMemberCard } from "@/components/team/team-member-card";
import {
  getDictionary,
  getLocalizedHref,
  isLocale,
  type Locale,
} from "@/content/site";
import { teamCopy } from "@/lib/team/copy";
import { getTeamIndexPath } from "@/lib/team/constants";
import { pickLocalizedText, toPublicTeamCard } from "@/lib/team/localize";
import { getPublicTeamDirectory } from "@/lib/team/queries";
import {
  buildTeamIndexMetadata,
  teamBreadcrumbJsonLd,
  teamDirectoryItemListJsonLd,
} from "@/lib/team/seo";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";
  return buildTeamIndexMetadata(locale);
}

export default async function TeamIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const copy = teamCopy[locale];
  const dict = getDictionary(locale);

  const data = await getPublicTeamDirectory();
  const cards = data.members.map((member) => toPublicTeamCard(locale, member));

  const memberCountByDepartment = new Map<string, number>();
  for (const card of cards) {
    if (!card.department) continue;
    memberCountByDepartment.set(
      card.department.slug,
      (memberCountByDepartment.get(card.department.slug) || 0) + 1,
    );
  }
  const departments = data.departments
    .map((department) => ({
      slug: department.slug,
      name: pickLocalizedText(locale, department.nameEn, department.nameFr),
      count: memberCountByDepartment.get(department.slug) || 0,
    }))
    .filter((department) => department.count > 0);

  const featured = cards.filter((card) => card.isFeatured).slice(0, 3);
  const breadcrumb = teamBreadcrumbJsonLd(locale, [
    { name: copy.breadcrumbHome, path: "/" },
    { name: copy.breadcrumbTeam, path: getTeamIndexPath(locale) },
  ]);
  const itemList = teamDirectoryItemListJsonLd(locale, cards);
  const countLabel = `${cards.length} ${
    cards.length === 1 ? copy.directory.resultsOne : copy.directory.resultsMany
  }`;
  const departmentCountLabel = `${departments.length} ${
    locale === "fr" ? "départements" : "departments"
  }`;

  return (
    <main>
      <JsonLd data={breadcrumb} />
      <JsonLd data={itemList} />

      <section className="container pb-8 pt-6 sm:pt-8 md:pt-12">
        <div className="gradient-border rounded-[2.1rem]">
          <div className="elevated-panel relative overflow-hidden px-5 py-8 sm:px-7 sm:py-9 md:px-10 md:py-12">
            <AnimatedGridBackground className="opacity-80 [mask-image:radial-gradient(circle_at_top_right,black,transparent_82%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.14),transparent_30%),radial-gradient(circle_at_80%_22%,rgba(251,113,133,0.12),transparent_26%),radial-gradient(circle_at_50%_100%,rgba(245,185,66,0.1),transparent_28%)]" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#22D3EE]/60 to-transparent" />

            <div className="relative z-10 grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
              <div>
                <span className="font-script text-3xl text-accent-3 md:text-4xl">
                  {copy.hero.script}
                </span>
                <p className="eyebrow mb-4 mt-3">{copy.hero.eyebrow}</p>
                <h1 className="max-w-4xl text-balance text-[clamp(2.5rem,8vw,4.6rem)] font-semibold leading-[0.98] text-foreground">
                  <span className="headline-gradient">{copy.hero.title}</span>
                </h1>
                <div className="headline-underline mt-6" aria-hidden="true" />
                <p className="mt-6 max-w-3xl text-pretty text-base leading-8 text-muted md:text-lg">
                  {copy.hero.description}
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Link
                    href={`${getTeamIndexPath(locale)}#team-directory`}
                    className="btn-primary justify-center px-5 py-3"
                  >
                    {copy.directory.title}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href={getLocalizedHref(locale, "/start-project")}
                    className="btn-secondary justify-center px-5 py-3"
                  >
                    {copy.profile.ctaAction}
                  </Link>
                </div>

                <div className="mt-8 flex flex-wrap gap-2.5">
                  <span className="trust-pill">{countLabel}</span>
                  {departments.length ? (
                    <span className="trust-pill">{departmentCountLabel}</span>
                  ) : null}
                </div>
              </div>

              <aside className="premium-card p-5 sm:p-6">
                <p className="eyebrow">{copy.intro.eyebrow}</p>
                <h2 className="mt-3 text-balance text-2xl font-semibold tracking-tight text-primary">
                  {copy.intro.title}
                </h2>
                <p className="mt-3 text-sm leading-7 text-muted">
                  {copy.intro.body}
                </p>
                <ul className="mt-5 grid gap-2.5">
                  {copy.intro.highlights.map((highlight) => (
                    <li
                      key={highlight}
                      className="subtle-tile flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium text-primary"
                    >
                      <CheckCircle2
                        className="size-4 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      {highlight}
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          </div>
        </div>
      </section>

      {featured.length ? (
        <section
          aria-labelledby="featured-professionals"
          className="container py-8 sm:py-10"
        >
          <div className="max-w-2xl">
            <p className="eyebrow">{copy.featured.eyebrow}</p>
            <h2
              id="featured-professionals"
              className="mt-3 text-balance text-3xl font-semibold tracking-tight text-primary sm:text-4xl"
            >
              {copy.featured.title}
            </h2>
            <p className="mt-3 text-base leading-8 text-muted">
              {copy.featured.description}
            </p>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((member, index) => (
              <TeamMemberCard
                key={member.id}
                locale={locale}
                member={member}
                priority={index === 0}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section
        id="team-directory"
        aria-labelledby="team-directory-heading"
        className="container scroll-mt-24 py-8 sm:py-10"
      >
        <div className="max-w-2xl">
          <p className="eyebrow">{copy.directory.eyebrow}</p>
          <h2
            id="team-directory-heading"
            className="mt-3 text-balance text-3xl font-semibold tracking-tight text-primary sm:text-4xl"
          >
            {copy.directory.title}
          </h2>
          <p className="mt-3 text-base leading-8 text-muted">
            {copy.directory.description}
          </p>
        </div>
        <div className="mt-6">
          <TeamDirectory
            locale={locale}
            members={cards}
            departments={departments}
          />
        </div>
      </section>

      <PremiumPageCta
        locale={locale}
        eyebrow={copy.profile.ctaEyebrow}
        title={copy.profile.ctaTitle}
        description={copy.profile.ctaBody}
        primaryAction={{ href: "/start-project", label: copy.profile.ctaAction }}
        secondaryAction={{ href: "/contact", label: dict.nav.contact }}
      />
    </main>
  );
}
