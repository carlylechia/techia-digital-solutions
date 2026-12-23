import "server-only";

import type { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";

type PrismaClient = NonNullable<ReturnType<typeof getPrisma>>;

export type AnalyticsRangeInput = {
  from: Date;
  to: Date;
  campaignId?: string | null;
};

export type AnalyticsBucket = {
  key: string;
  label: string;
  impressions: number;
  dismissals: number;
  chatOpened: number;
  ctaClicks: number;
  responses: number;
  leads: number;
  conversions: number;
};

export type EngagementAnalytics = {
  totals: AnalyticsBucket;
  rates: {
    engagementRate: number;
    dismissalRate: number;
    chatOpenRate: number;
    responseRate: number;
    leadConversionRate: number;
  };
  byCampaign: AnalyticsBucket[];
  byPage: Array<{ key: string; impressions: number; chatOpened: number }>;
  byDevice: Array<{ key: string; impressions: number }>;
  byLocale: Array<{ key: string; impressions: number }>;
  aiUsage: Array<{
    mode: string;
    requests: number;
    totalTokens: number;
    estimatedCost: number;
  }>;
  leadScores: Array<{ score: string; count: number }>;
};

function rate(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

function emptyBucket(key: string, label = key): AnalyticsBucket {
  return {
    key,
    label,
    impressions: 0,
    dismissals: 0,
    chatOpened: 0,
    ctaClicks: 0,
    responses: 0,
    leads: 0,
    conversions: 0,
  };
}

function applyEventCount(bucket: AnalyticsBucket, eventType: string, count: number) {
  switch (eventType) {
    case "IMPRESSION":
      bucket.impressions += count;
      break;
    case "DISMISSAL":
      bucket.dismissals += count;
      break;
    case "CHAT_OPENED":
      bucket.chatOpened += count;
      break;
    case "CTA_CLICKED":
      bucket.ctaClicks += count;
      break;
    case "RESPONSE_COMPLETED":
      bucket.responses += count;
      break;
    default:
      break;
  }
}

function buildRates(totals: AnalyticsBucket) {
  const engaged = Math.max(totals.chatOpened, totals.ctaClicks);
  return {
    engagementRate: rate(engaged, totals.impressions),
    dismissalRate: rate(totals.dismissals, totals.impressions),
    chatOpenRate: rate(totals.chatOpened, totals.impressions),
    responseRate: rate(totals.responses, totals.impressions),
    leadConversionRate: rate(totals.leads, totals.impressions),
  };
}

/**
 * Aggregates engagement performance in the database. No raw event rows are
 * loaded into application memory.
 */
export async function getEngagementAnalytics(
  prisma: PrismaClient,
  range: AnalyticsRangeInput,
): Promise<EngagementAnalytics> {
  const where: Prisma.EngagementEventWhereInput = {
    createdAt: { gte: range.from, lte: range.to },
    ...(range.campaignId ? { campaignId: range.campaignId } : {}),
  };

  const [
    byEventType,
    byCampaignAndType,
    byPage,
    byDevice,
    byLocale,
    leads,
    conversions,
    aiUsage,
    leadScores,
    campaigns,
  ] = await Promise.all([
    prisma.engagementEvent.groupBy({
      by: ["eventType"],
      where,
      _count: { _all: true },
    }),
    prisma.engagementEvent.groupBy({
      by: ["campaignId", "eventType"],
      where: { ...where, campaignId: { not: null } },
      _count: { _all: true },
    }),
    prisma.engagementEvent.groupBy({
      by: ["pagePath"],
      where: { ...where, eventType: "IMPRESSION", pagePath: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { pagePath: "desc" } },
      take: 12,
    }),
    prisma.engagementEvent.groupBy({
      by: ["device"],
      where: { ...where, eventType: "IMPRESSION", device: { not: null } },
      _count: { _all: true },
    }),
    prisma.engagementEvent.groupBy({
      by: ["locale"],
      where: { ...where, eventType: "IMPRESSION", locale: { not: null } },
      _count: { _all: true },
    }),
    prisma.aILead.count({
      where: {
        createdAt: { gte: range.from, lte: range.to },
        ...(range.campaignId ? { campaignId: range.campaignId } : { campaignId: { not: null } }),
      },
    }),
    prisma.campaignConversion.count({
      where: {
        createdAt: { gte: range.from, lte: range.to },
        ...(range.campaignId ? { campaignId: range.campaignId } : {}),
      },
    }),
    prisma.aIUsage.groupBy({
      by: ["engagementMode"],
      where: {
        createdAt: { gte: range.from, lte: range.to },
        requestType: "PUBLIC_AGENT",
      },
      _sum: { totalTokens: true, estimatedCost: true },
      _count: { _all: true },
    }),
    prisma.aILead.groupBy({
      by: ["leadScore"],
      where: {
        createdAt: { gte: range.from, lte: range.to },
        ...(range.campaignId ? { campaignId: range.campaignId } : { campaignId: { not: null } }),
      },
      _count: { _all: true },
    }),
    prisma.engagementCampaign.findMany({
      select: { id: true, name: true },
      take: 200,
    }),
  ]);

  const campaignNames = new Map(campaigns.map((campaign) => [campaign.id, campaign.name]));

  const totals = emptyBucket("all", "All campaigns");
  for (const row of byEventType) applyEventCount(totals, row.eventType, row._count._all);
  totals.leads = leads;
  totals.conversions = conversions;

  const campaignBuckets = new Map<string, AnalyticsBucket>();
  for (const row of byCampaignAndType) {
    if (!row.campaignId) continue;
    const bucket =
      campaignBuckets.get(row.campaignId) ??
      emptyBucket(row.campaignId, campaignNames.get(row.campaignId) ?? row.campaignId);
    applyEventCount(bucket, row.eventType, row._count._all);
    campaignBuckets.set(row.campaignId, bucket);
  }

  // Leads and conversions are attributed per campaign as well.
  const [leadsByCampaign, conversionsByCampaign] = await Promise.all([
    prisma.aILead.groupBy({
      by: ["campaignId"],
      where: {
        createdAt: { gte: range.from, lte: range.to },
        campaignId: { not: null },
        ...(range.campaignId ? { campaignId: range.campaignId } : {}),
      },
      _count: { _all: true },
    }),
    prisma.campaignConversion.groupBy({
      by: ["campaignId"],
      where: {
        createdAt: { gte: range.from, lte: range.to },
        ...(range.campaignId ? { campaignId: range.campaignId } : {}),
      },
      _count: { _all: true },
    }),
  ]);
  for (const row of leadsByCampaign) {
    if (!row.campaignId) continue;
    const bucket =
      campaignBuckets.get(row.campaignId) ??
      emptyBucket(row.campaignId, campaignNames.get(row.campaignId) ?? row.campaignId);
    bucket.leads = row._count._all;
    campaignBuckets.set(row.campaignId, bucket);
  }
  for (const row of conversionsByCampaign) {
    const bucket = campaignBuckets.get(row.campaignId);
    if (bucket) bucket.conversions = row._count._all;
  }

  return {
    totals,
    rates: buildRates(totals),
    byCampaign: [...campaignBuckets.values()].sort(
      (a, b) => b.impressions - a.impressions,
    ),
    byPage: byPage.map((row) => ({
      key: row.pagePath ?? "unknown",
      impressions: row._count._all,
      chatOpened: 0,
    })),
    byDevice: byDevice.map((row) => ({
      key: row.device ?? "unknown",
      impressions: row._count._all,
    })),
    byLocale: byLocale.map((row) => ({
      key: row.locale ?? "unknown",
      impressions: row._count._all,
    })),
    aiUsage: aiUsage.map((row) => ({
      mode: row.engagementMode ?? "UNKNOWN",
      requests: row._count._all,
      totalTokens: row._sum.totalTokens ?? 0,
      estimatedCost: row._sum.estimatedCost ?? 0,
    })),
    leadScores: leadScores.map((row) => ({
      score: row.leadScore,
      count: row._count._all,
    })),
  };
}

export async function getEngagementQuickStats(prisma: PrismaClient) {
  const to = new Date();
  const from = new Date(to.getTime() - 7 * 24 * 60 * 60 * 1000);
  const where: Prisma.EngagementEventWhereInput = {
    createdAt: { gte: from, lte: to },
  };
  try {
    const [impressions, chatOpened, dismissals, leads] = await Promise.all([
      prisma.engagementEvent.count({ where: { ...where, eventType: "IMPRESSION" } }),
      prisma.engagementEvent.count({ where: { ...where, eventType: "CHAT_OPENED" } }),
      prisma.engagementEvent.count({ where: { ...where, eventType: "DISMISSAL" } }),
      prisma.aILead.count({ where: { createdAt: { gte: from }, campaignId: { not: null } } }),
    ]);
    return { impressions, chatOpened, dismissals, leads, from, to };
  } catch {
    return null;
  }
}
