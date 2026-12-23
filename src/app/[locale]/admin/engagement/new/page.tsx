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
import { guardEngagementAdmin } from "../guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New engagement campaign · Admin · teChia",
  robots: { index: false, follow: false },
};

export default async function NewEngagementCampaignPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;

  const guard = await guardEngagementAdmin("engagement.manage", locale);
  if (guard.kind === "login") return <EngagementLoginShell locale={locale} />;
  if (guard.kind === "no-db") return <EngagementDatabaseNotice />;

  return (
    <main className="min-h-dvh bg-background px-3 pb-28 pt-5 text-primary sm:px-4 sm:pb-12 sm:pt-8">
      <div className="mx-auto max-w-7xl">
        <AdminSubpageHeader
          locale={locale}
          eyebrow="Website engagement"
          title="New campaign"
          description="Start from a template or configure each rule. New campaigns are created as drafts until you activate them."
          icon={Megaphone}
          backHref={`/${locale}/admin/engagement`}
          backLabel="Engagement"
        />
        <EngagementCampaignEditor
          locale={locale}
          initial={null}
          templates={CAMPAIGN_TEMPLATES}
        />
      </div>
    </main>
  );
}
