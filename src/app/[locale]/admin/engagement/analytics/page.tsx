import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarChart3 } from "lucide-react";
import { AdminSubpageHeader } from "@/components/admin/admin-subpage-header";
import {
  EngagementDatabaseNotice,
  EngagementLoginShell,
  EngagementSchemaNotice,
} from "@/components/admin/engagement/engagement-guard-ui";
import { isLocale, type Locale } from "@/content/site";
import {
  getEngagementAnalytics,
  type AnalyticsBucket,
} from "@/lib/engagement/analytics";
import { listEngagementCampaigns } from "@/lib/engagement/service";
import { getErrorMessage, isPrismaSchemaDriftError } from "@/lib/prisma-errors";
import { guardEngagementAdmin } from "../guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Engagement analytics · Admin · teChia",
  robots: { index: false, follow: false },
};

function parseDate(value: string | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

function formatRangeDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function pct(value: number) {
  return `${value.toFixed(1)}%`;
}

function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border/80 bg-surface/85 p-4 backdrop-blur-xl">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold text-primary">{value}</p>
      {hint ? <p className="mt-1 text-[10px] text-muted/80">{hint}</p> : null}
    </div>
  );
}

function BucketTable({
  title,
  buckets,
  firstColumn,
}: {
  title: string;
  buckets: AnalyticsBucket[];
  firstColumn: string;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border/80 bg-surface/85 backdrop-blur-xl">
      <div className="border-b border-border/70 px-4 py-3">
        <h2 className="text-sm font-semibold text-primary">{title}</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead>
            <tr className="border-b border-border/60 bg-background/40 text-[10px] uppercase tracking-[0.1em] text-muted">
              <th className="px-4 py-2 font-bold">{firstColumn}</th>
              <th className="px-4 py-2 font-bold">Impr.</th>
              <th className="px-4 py-2 font-bold">Dismiss</th>
              <th className="px-4 py-2 font-bold">Chats</th>
              <th className="px-4 py-2 font-bold">CTA</th>
              <th className="px-4 py-2 font-bold">Responses</th>
              <th className="px-4 py-2 font-bold">Leads</th>
              <th className="px-4 py-2 font-bold">Conversions</th>
            </tr>
          </thead>
          <tbody>
            {buckets.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-muted">
                  No data for this period.
                </td>
              </tr>
            ) : (
              buckets.map((bucket) => (
                <tr key={bucket.key} className="border-b border-border/40 last:border-0">
                  <td className="max-w-[240px] truncate px-4 py-2 text-primary">{bucket.label}</td>
                  <td className="px-4 py-2 text-muted">{bucket.impressions}</td>
                  <td className="px-4 py-2 text-muted">{bucket.dismissals}</td>
                  <td className="px-4 py-2 text-muted">{bucket.chatOpened}</td>
                  <td className="px-4 py-2 text-muted">{bucket.ctaClicks}</td>
                  <td className="px-4 py-2 text-muted">{bucket.responses}</td>
                  <td className="px-4 py-2 text-muted">{bucket.leads}</td>
                  <td className="px-4 py-2 text-muted">{bucket.conversions}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function EngagementAnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;

  const guard = await guardEngagementAdmin("engagement.analytics.view", locale);
  if (guard.kind === "login") return <EngagementLoginShell locale={locale} />;
  if (guard.kind === "no-db") return <EngagementDatabaseNotice />;

  const sp = await searchParams;
  const read = (key: string) => {
    const value = sp[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const to = parseDate(read("to"), new Date());
  to.setHours(23, 59, 59, 999);
  const from = parseDate(
    read("from"),
    new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000),
  );
  from.setHours(0, 0, 0, 0);
  const campaignId = read("campaign") || null;

  let campaigns: Array<{ id: string; name: string }> = [];
  let analytics = null;
  let schemaError: unknown = null;

  try {
    const [campaignRows, analyticsResult] = await Promise.all([
      listEngagementCampaigns(guard.prisma),
      getEngagementAnalytics(guard.prisma, { from, to, campaignId }),
    ]);
    campaigns = campaignRows.map((campaign) => ({
      id: campaign.id,
      name: campaign.name,
    }));
    analytics = analyticsResult;
  } catch (error) {
    schemaError = error;
    console.error("admin_engagement_analytics_failed", getErrorMessage(error));
  }

  if (!analytics) {
    if (isPrismaSchemaDriftError(schemaError, ["EngagementEvent", "CampaignConversion"])) {
      return <EngagementSchemaNotice />;
    }
    return <EngagementDatabaseNotice />;
  }

  return (
    <main className="min-h-dvh bg-background px-3 pb-28 pt-5 text-primary sm:px-4 sm:pb-12 sm:pt-8">
      <div className="mx-auto max-w-7xl">
        <AdminSubpageHeader
          locale={locale}
          eyebrow="Website engagement"
          title="Engagement analytics"
          description="Impressions, engagement, leads and verified campaign conversions. Purchase revenue is only counted from verified Academy payment webhooks."
          icon={BarChart3}
          backHref={`/${locale}/admin/engagement`}
          backLabel="Engagement"
        />

        <form className="mb-4 flex flex-wrap items-end gap-2 rounded-2xl border border-border/80 bg-surface/85 p-3 backdrop-blur-xl">
          <label className="grid gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
            From
            <input
              type="date"
              name="from"
              defaultValue={formatRangeDate(from)}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-primary"
            />
          </label>
          <label className="grid gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
            To
            <input
              type="date"
              name="to"
              defaultValue={formatRangeDate(to)}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-primary"
            />
          </label>
          <label className="grid gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
            Campaign
            <select
              name="campaign"
              defaultValue={campaignId ?? ""}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-primary"
            >
              <option value="">All campaigns</option>
              {campaigns.map((campaign) => (
                <option key={campaign.id} value={campaign.id}>
                  {campaign.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white"
          >
            Apply
          </button>
          <Link
            href={`/${locale}/admin/engagement/analytics`}
            className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted hover:text-primary"
          >
            Reset
          </Link>
        </form>

        <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Impressions" value={analytics.totals.impressions} />
          <StatCard
            label="Engagement rate"
            value={pct(analytics.rates.engagementRate)}
            hint="Chat opens or CTA clicks / impressions"
          />
          <StatCard
            label="Dismissal rate"
            value={pct(analytics.rates.dismissalRate)}
          />
          <StatCard
            label="Lead conversion"
            value={pct(analytics.rates.leadConversionRate)}
            hint="Attributed leads / impressions"
          />
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Chat opens" value={analytics.totals.chatOpened} />
          <StatCard label="CTA clicks" value={analytics.totals.ctaClicks} />
          <StatCard label="Flow responses" value={analytics.totals.responses} />
          <StatCard
            label="Attributed leads"
            value={analytics.totals.leads}
            hint={`${analytics.totals.conversions} recorded conversions`}
          />
        </div>

        <div className="grid gap-4">
          <BucketTable
            title="Performance by campaign"
            buckets={analytics.byCampaign}
            firstColumn="Campaign"
          />

          <div className="grid gap-4 lg:grid-cols-3">
            <section className="rounded-2xl border border-border/80 bg-surface/85 p-4 backdrop-blur-xl">
              <h2 className="text-sm font-semibold text-primary">Top pages</h2>
              <div className="mt-3 grid gap-2">
                {analytics.byPage.length === 0 ? (
                  <p className="text-xs text-muted">No impressions yet.</p>
                ) : (
                  analytics.byPage.map((row) => (
                    <div key={row.key} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-muted">{row.key}</span>
                      <span className="font-semibold text-primary">{row.impressions}</span>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-border/80 bg-surface/85 p-4 backdrop-blur-xl">
              <h2 className="text-sm font-semibold text-primary">By device</h2>
              <div className="mt-3 grid gap-2">
                {analytics.byDevice.length === 0 ? (
                  <p className="text-xs text-muted">No impressions yet.</p>
                ) : (
                  analytics.byDevice.map((row) => (
                    <div key={row.key} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted">{row.key}</span>
                      <span className="font-semibold text-primary">{row.impressions}</span>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-border/80 bg-surface/85 p-4 backdrop-blur-xl">
              <h2 className="text-sm font-semibold text-primary">By language</h2>
              <div className="mt-3 grid gap-2">
                {analytics.byLocale.length === 0 ? (
                  <p className="text-xs text-muted">No impressions yet.</p>
                ) : (
                  analytics.byLocale.map((row) => (
                    <div key={row.key} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted">{row.key.toUpperCase()}</span>
                      <span className="font-semibold text-primary">{row.impressions}</span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
            <section className="overflow-hidden rounded-2xl border border-border/80 bg-surface/85 backdrop-blur-xl">
              <div className="border-b border-border/70 px-4 py-3">
                <h2 className="text-sm font-semibold text-primary">AI usage by entry mode</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-border/60 bg-background/40 text-[10px] uppercase tracking-[0.1em] text-muted">
                      <th className="px-4 py-2 font-bold">Mode</th>
                      <th className="px-4 py-2 font-bold">Requests</th>
                      <th className="px-4 py-2 font-bold">Tokens</th>
                      <th className="px-4 py-2 font-bold">Est. cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.aiUsage.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-muted">
                          No AI requests in this period.
                        </td>
                      </tr>
                    ) : (
                      analytics.aiUsage.map((row) => (
                        <tr key={row.mode} className="border-b border-border/40 last:border-0">
                          <td className="px-4 py-2 text-primary">{row.mode.replaceAll("_", " ")}</td>
                          <td className="px-4 py-2 text-muted">{row.requests}</td>
                          <td className="px-4 py-2 text-muted">{row.totalTokens.toLocaleString()}</td>
                          <td className="px-4 py-2 text-muted">${row.estimatedCost.toFixed(4)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl border border-border/80 bg-surface/85 p-4 backdrop-blur-xl">
              <h2 className="text-sm font-semibold text-primary">Attributed lead scores</h2>
              <div className="mt-3 grid gap-2">
                {analytics.leadScores.length === 0 ? (
                  <p className="text-xs text-muted">No attributed leads yet.</p>
                ) : (
                  analytics.leadScores.map((row) => (
                    <div key={row.score} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted">{row.score}</span>
                      <span className="font-semibold text-primary">{row.count}</span>
                    </div>
                  ))
                )}
              </div>
              <p className="mt-4 border-t border-border/60 pt-3 text-[10px] leading-4 text-muted/80">
                “Leads” counts submitted enquiries. “Conversions” counts recorded
                conversion events; it is not revenue. Academy revenue is verified
                separately through payment webhooks.
              </p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
