import type { Metadata } from "next";
import { QuoteForm } from "@/components/site/forms";
import { PremiumPageCta } from "@/components/ui/premium-page-cta";
import { PremiumPageHero } from "@/components/ui/premium-page-hero";
import {
  getDictionary,
  getLocalizedSectionHref,
  isLocale,
  mergedPageAnchors,
  type Locale,
} from "@/content/site";
import { createMetadata } from "@/lib/seo";
import { getPublicAppPath } from "@/lib/site-routes";
import { pickLocalizedText } from "@/lib/team/localize";
import { resolvePublishedTeamMemberForInquiry } from "@/lib/team/queries";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ context?: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";
  const dict = getDictionary(locale);
  const { context } = await searchParams;
  const cleanContext =
    typeof context === "string" && /^[a-z0-9-]{1,80}$/i.test(context)
      ? context
      : "";
  const query = cleanContext
    ? `?${new URLSearchParams({ context: cleanContext }).toString()}`
    : "";
  return createMetadata({
    locale,
    title: dict.pages.startProject.metaTitle,
    description: dict.pages.startProject.metaDescription,
    canonicalPath: `${getPublicAppPath("/start-project")}${query}`,
  });
}
export default async function StartProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ team?: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const dict = getDictionary(locale);
  const { team } = await searchParams;
  const cleanTeamSlug =
    typeof team === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(team) && team.length <= 120
      ? team
      : "";
  const professionalRow = cleanTeamSlug
    ? await resolvePublishedTeamMemberForInquiry(cleanTeamSlug)
    : null;
  const professional = professionalRow
    ? {
        id: professionalRow.id,
        slug: professionalRow.slug,
        displayName: professionalRow.displayName,
        professionalTitle: pickLocalizedText(
          locale,
          professionalRow.professionalTitleEn,
          professionalRow.professionalTitleFr,
        ),
      }
    : null;

  return (
    <main>
      <PremiumPageHero
        locale={locale}
        eyebrow={dict.nav.startProject}
        title={dict.pages.startProject.title}
        description={dict.pages.startProject.description}
        badges={[
          dict.sections.services,
          dict.sections.solutions,
          dict.sections.pricing,
        ]}
        actions={[
          { href: "/contact", label: dict.nav.contact, variant: "secondary" },
        ]}
        aside={
          <div className="grid gap-4">
            {[
              dict.home.problemTitle,
              dict.home.digitalHomeTitle,
              dict.home.europeTitle,
            ].map((item) => (
              <div
                key={item}
                className="subtle-tile-strong rounded-[1.4rem] p-5 text-sm leading-7 text-muted"
              >
                {item}
              </div>
            ))}
          </div>
        }
      />

      <section className="container pb-20">
        <QuoteForm locale={locale} professional={professional} />
      </section>

      <PremiumPageCta
        locale={locale}
        title={dict.home.finalCtaTitle}
        description={dict.pages.startProject.description}
        primaryAction={{ href: "/contact", label: dict.nav.contact }}
        secondaryAction={{
          href: getLocalizedSectionHref(
            locale,
            "/about",
            mergedPageAnchors.about.portfolio,
          ),
          label: dict.nav.portfolio,
        }}
      />
    </main>
  );
}
