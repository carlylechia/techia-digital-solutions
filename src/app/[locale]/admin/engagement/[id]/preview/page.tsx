import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Megaphone } from "lucide-react";
import { AdminSubpageHeader } from "@/components/admin/admin-subpage-header";
import { EngagementPreviewStudio } from "@/components/admin/engagement/EngagementPreviewStudio";
import {
  EngagementDatabaseNotice,
  EngagementLoginShell,
} from "@/components/admin/engagement/engagement-guard-ui";
import { isLocale, type Locale } from "@/content/site";
import {
  campaignToPublic,
  getEngagementCampaign,
} from "@/lib/engagement/service";
import { guardEngagementAdmin } from "../../guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Preview engagement campaign · Admin · teChia",
  robots: { index: false, follow: false },
};

export default async function PreviewEngagementCampaignPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: rawLocale, id } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;

  const guard = await guardEngagementAdmin("engagement.view", locale);
  if (guard.kind === "login") return <EngagementLoginShell locale={locale} />;
  if (guard.kind === "no-db") return <EngagementDatabaseNotice />;

  const campaign = await getEngagementCampaign(guard.prisma, id);
  if (!campaign) notFound();

  return (
    <main className="min-h-dvh bg-background px-3 pb-28 pt-5 text-primary sm:px-4 sm:pb-12 sm:pt-8">
      <div className="mx-auto max-w-7xl">
        <AdminSubpageHeader
          locale={locale}
          eyebrow="Website engagement"
          title="Campaign preview"
          description={`${campaign.name} · ${campaign.interactionType.replaceAll("_", " ")}`}
          icon={Megaphone}
          backHref={`/${locale}/admin/engagement/${campaign.id}`}
          backLabel="Edit campaign"
        >
          <Link
            href={`/${locale}/admin/engagement`}
            className="rounded-full border border-border bg-background/60 px-3.5 py-2 text-xs font-semibold text-muted hover:text-primary"
          >
            All campaigns
          </Link>
        </AdminSubpageHeader>
        <EngagementPreviewStudio
          campaignEn={campaignToPublic(campaign, "en")}
          campaignFr={campaignToPublic(campaign, "fr")}
        />
      </div>
    </main>
  );
}
