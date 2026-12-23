import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarChart3, Megaphone, Plus } from "lucide-react";
import { AdminSubpageHeader } from "@/components/admin/admin-subpage-header";
import { EngagementCampaignActions } from "@/components/admin/engagement/EngagementCampaignActions";
import { EngagementSettingsForm } from "@/components/admin/engagement/EngagementSettingsForm";
import {
  EngagementDatabaseNotice,
  EngagementLoginShell,
  EngagementSchemaNotice,
} from "@/components/admin/engagement/engagement-guard-ui";
import { isLocale, type Locale } from "@/content/site";
import { hasPermission } from "@/lib/admin/permissions";
import { getErrorMessage, isPrismaSchemaDriftError } from "@/lib/prisma-errors";
import { getEngagementQuickStats } from "@/lib/engagement/analytics";
import {
  getEngagementSettings,
  listEngagementCampaigns,
} from "@/lib/engagement/service";
import { guardEngagementAdmin } from "./guard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";
  return {
    title:
      locale === "fr"
        ? "Engagement du site · Admin · teChia"
        : "Website Engagement · Admin · teChia",
    robots: { index: false, follow: false },
  };
}

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-green-500/10 text-green-400 border-green-500/20",
  DRAFT: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  PAUSED: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  ARCHIVED: "bg-red-500/10 text-red-400 border-red-500/20",
};

function formatDate(date: Date, locale: Locale) {
  return date.toLocaleDateString(locale === "fr" ? "fr-FR" : "en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function EngagementAdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;

  const guard = await guardEngagementAdmin("engagement.view", locale);
  if (guard.kind === "login") return <EngagementLoginShell locale={locale} />;
  if (guard.kind === "no-db") return <EngagementDatabaseNotice />;

  const { prisma, user } = guard;
  const canManage = hasPermission(user.permissions, "engagement.manage");
  const canViewAnalytics = hasPermission(
    user.permissions,
    "engagement.analytics.view",
  );

  let data: Awaited<
    ReturnType<typeof listEngagementCampaigns>
  > | null = null;
  let settings = null;
  let stats = null;
  let schemaError: unknown = null;

  try {
    const [campaigns, settingsRow, quickStats] = await Promise.all([
      listEngagementCampaigns(prisma),
      getEngagementSettings(prisma),
      getEngagementQuickStats(prisma),
    ]);
    data = campaigns;
    settings = settingsRow;
    stats = quickStats;
  } catch (error) {
    schemaError = error;
    console.error("admin_engagement_load_failed", getErrorMessage(error));
  }

  if (!data) {
    if (isPrismaSchemaDriftError(schemaError, ["EngagementCampaign", "EngagementSetting"])) {
      return <EngagementSchemaNotice />;
    }
    return <EngagementDatabaseNotice />;
  }

  const campaigns = data;
  const activeCount = campaigns.filter((campaign) => campaign.status === "ACTIVE").length;
  const draftCount = campaigns.filter((campaign) => campaign.status === "DRAFT").length;

  return (
    <main className="min-h-dvh bg-background px-3 pb-28 pt-5 text-primary sm:px-4 sm:pb-12 sm:pt-8">
      <div className="mx-auto max-w-7xl">
        <AdminSubpageHeader
          locale={locale}
          eyebrow="Growth tools"
          title="Website Engagement"
          description="Configure welcome prompts, exit intent, contextual prompts and active directives across the public site. Campaigns start as drafts."
          icon={Megaphone}
        >
          <div className="flex flex-wrap gap-2">
            {canManage ? (
              <Link
                href={`/${locale}/admin/engagement/new`}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent/90"
              >
                <Plus className="size-3.5" /> New campaign
              </Link>
            ) : null}
            {canViewAnalytics ? (
              <Link
                href={`/${locale}/admin/engagement/analytics`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3.5 py-2 text-xs font-semibold text-muted hover:border-accent/40 hover:text-primary"
              >
                <BarChart3 className="size-3.5" /> Analytics
              </Link>
            ) : null}
          </div>
        </AdminSubpageHeader>

        <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Active campaigns", value: activeCount },
            { label: "Drafts", value: draftCount },
            {
              label: "Impressions (7d)",
              value: stats?.impressions ?? 0,
            },
            { label: "Chats opened (7d)", value: stats?.chatOpened ?? 0 },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-border/80 bg-surface/85 p-4 backdrop-blur-xl"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                {card.label}
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-primary">
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {settings ? (
          <section className="mb-4 rounded-2xl border border-border/80 bg-surface/85 p-4 backdrop-blur-xl sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-primary">Feature flags</h2>
                <p className="text-[11px] text-muted">
                  Each surface can be disabled independently without a deployment.
                </p>
              </div>
            </div>
            <EngagementSettingsForm
              key={JSON.stringify(settings)}
              settings={settings}
              locale={locale}
              canManage={canManage}
            />
          </section>
        ) : null}

        <section className="overflow-hidden rounded-2xl border border-border/80 bg-surface/85 shadow-[0_20px_55px_-34px_rgba(8,20,36,0.5)] backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
            <h2 className="text-sm font-semibold text-primary">Campaigns</h2>
            <p className="text-[11px] text-muted">
              Priority resolves conflicts · highest wins
            </p>
          </div>

          {campaigns.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm text-muted">
                No engagement campaigns yet.
              </p>
              {canManage ? (
                <Link
                  href={`/${locale}/admin/engagement/new`}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="size-3.5" /> Create the first campaign
                </Link>
              ) : null}
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {campaigns.map((campaign) => (
                <div
                  key={campaign.id}
                  className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-background/50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/${locale}/admin/engagement/${campaign.id}`}
                        className="truncate text-sm font-semibold text-primary hover:text-accent"
                      >
                        {campaign.name}
                      </Link>
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          STATUS_STYLES[campaign.status] ?? STATUS_STYLES.DRAFT
                        }`}
                      >
                        {campaign.status}
                      </span>
                      <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold text-muted">
                        {campaign.interactionType.replaceAll("_", " ")}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-muted">
                      {campaign.headlineEn} · priority {campaign.priority} · every{" "}
                      {campaign.frequencyDays}d · max {campaign.maxPerSession}/session ·{" "}
                      {formatDate(campaign.updatedAt, locale)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/${locale}/admin/engagement/${campaign.id}/preview`}
                      className="rounded-full border border-border px-2.5 py-1 text-[10px] font-semibold text-muted hover:border-accent hover:text-accent"
                    >
                      Preview
                    </Link>
                    <EngagementCampaignActions
                      campaignId={campaign.id}
                      status={campaign.status}
                      locale={locale}
                      canManage={canManage}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
