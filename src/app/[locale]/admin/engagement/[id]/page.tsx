import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Megaphone } from "lucide-react";
import { AdminSubpageHeader } from "@/components/admin/admin-subpage-header";
import { EngagementCampaignEditor } from "@/components/admin/engagement/EngagementCampaignEditor";
import {
  EngagementDatabaseNotice,
  EngagementLoginShell,
} from "@/components/admin/engagement/engagement-guard-ui";
import { isLocale, type Locale } from "@/content/site";
import { CAMPAIGN_TEMPLATES } from "@/lib/engagement/default-campaigns";
import {
  campaignToEditorValue,
  getEngagementCampaign,
} from "@/lib/engagement/service";
import { guardEngagementAdmin } from "../guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit engagement campaign · Admin · teChia",
  robots: { index: false, follow: false },
};

export default async function EditEngagementCampaignPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: rawLocale, id } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;

  const guard = await guardEngagementAdmin("engagement.manage", locale);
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
          title={campaign.name}
          description={`${campaign.interactionType.replaceAll("_", " ")} · ${
            campaign.status
          } · priority ${campaign.priority}`}
          icon={Megaphone}
          backHref={`/${locale}/admin/engagement`}
          backLabel="Engagement"
        />
        <EngagementCampaignEditor
          locale={locale}
          campaignId={campaign.id}
          initial={campaignToEditorValue(campaign)}
          templates={CAMPAIGN_TEMPLATES}
        />
      </div>
    </main>
  );
}
