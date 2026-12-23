import "server-only";

import type {
  EngagementCampaign,
  EngagementSetting,
  Prisma,
} from "@prisma/client";
import type { Locale } from "@/content/site";
import {
  DEFAULT_ENGAGEMENT_SETTINGS,
  ENGAGEMENT_EVENT_TYPES,
  type EngagementDevice,
  type EngagementEventType,
  type EngagementInteractionType,
  type EngagementQuestionFlow,
  type EngagementSettingsSnapshot,
  type EngagementTriggerType,
  type EngagementVisitorTargeting,
  type LocalizedCopy,
  type PublicEngagementCampaign,
  type PublicEngagementConfig,
} from "./types";
import type { EngagementCampaignInput } from "./validation";
import {
  isFeatureEnabledForInteraction,
  isFrequencyBlocked,
  matchesTargeting,
  safeNavigationHref,
  type FrequencyState,
  type RuleCampaign,
} from "./rules";
import { getPrisma } from "@/lib/prisma";

type PrismaClient = NonNullable<ReturnType<typeof getPrisma>>;

// ─── Small typed helpers around additive JSON columns ────────────────────────

export function jsonStringArray(value: Prisma.JsonValue | null): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function jsonLocalized(
  value: Prisma.JsonValue | null,
): LocalizedCopy | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.en !== "string" || !raw.en.trim()) return null;
  return {
    en: raw.en,
    fr: typeof raw.fr === "string" && raw.fr.trim() ? raw.fr : undefined,
  };
}

export function jsonQuestionFlow(
  value: Prisma.JsonValue | null,
): EngagementQuestionFlow | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  if (raw.version !== 1 || !Array.isArray(raw.steps)) return null;
  return value as unknown as EngagementQuestionFlow;
}

function jsonDeviceTargeting(
  value: Prisma.JsonValue | null,
): EngagementDevice[] {
  return jsonStringArray(value).filter((item): item is EngagementDevice =>
    ["desktop", "tablet", "mobile"].includes(item),
  );
}

function localizedToJson(
  copy: LocalizedCopy | null | undefined,
): Prisma.InputJsonValue | undefined {
  if (!copy) return undefined;
  return copy.fr ? { en: copy.en, fr: copy.fr } : { en: copy.en };
}

// ─── Settings with a short-lived server cache ────────────────────────────────

type CacheEntry<T> = { value: T; expiresAt: number };
const CACHE_TTL_MS = 30_000;

let settingsCache: CacheEntry<EngagementSettingsSnapshot> | null = null;
let campaignsCache: CacheEntry<EngagementCampaign[]> | null = null;

export function invalidateEngagementCache() {
  settingsCache = null;
  campaignsCache = null;
}

function settingsFromRow(row: EngagementSetting): EngagementSettingsSnapshot {
  return {
    growthAgentEnabled: row.growthAgentEnabled,
    welcomeEnabled: row.welcomeEnabled,
    exitIntentEnabled: row.exitIntentEnabled,
    contextualPromptsEnabled: row.contextualPromptsEnabled,
    activeDirectivesEnabled: row.activeDirectivesEnabled,
  };
}

export async function getEngagementSettings(
  prisma: PrismaClient | null,
): Promise<EngagementSettingsSnapshot> {
  if (!prisma) return DEFAULT_ENGAGEMENT_SETTINGS;
  if (settingsCache && settingsCache.expiresAt > Date.now()) {
    return settingsCache.value;
  }
  try {
    const row = await prisma.engagementSetting.findUnique({
      where: { id: "default" },
    });
    const value = row ? settingsFromRow(row) : DEFAULT_ENGAGEMENT_SETTINGS;
    settingsCache = { value, expiresAt: Date.now() + CACHE_TTL_MS };
    return value;
  } catch {
    return DEFAULT_ENGAGEMENT_SETTINGS;
  }
}

export async function saveEngagementSettings(
  prisma: PrismaClient,
  input: EngagementSettingsSnapshot,
  adminId: string,
): Promise<EngagementSettingsSnapshot> {
  const row = await prisma.engagementSetting.upsert({
    where: { id: "default" },
    update: { ...input, updatedById: adminId },
    create: { id: "default", ...input, updatedById: adminId },
  });
  invalidateEngagementCache();
  return settingsFromRow(row);
}

// ─── Campaign mapping ────────────────────────────────────────────────────────

export function campaignToRule(campaign: EngagementCampaign): RuleCampaign {
  return {
    id: campaign.id,
    interactionType: campaign.interactionType as EngagementInteractionType,
    triggerType: campaign.triggerType,
    pageIncludePatterns: jsonStringArray(campaign.pageIncludePatterns),
    pageExcludePatterns: jsonStringArray(campaign.pageExcludePatterns),
    deviceTargeting: jsonDeviceTargeting(campaign.deviceTargeting),
    localeTargeting: jsonStringArray(campaign.localeTargeting).filter(
      (item): item is "en" | "fr" => item === "en" || item === "fr",
    ),
    visitorTargeting:
      campaign.visitorTargeting as EngagementVisitorTargeting,
    delaySeconds: campaign.delaySeconds,
    scrollThreshold: campaign.scrollThreshold,
    minPagesViewed: campaign.minPagesViewed,
    timeOnPageSeconds: campaign.timeOnPageSeconds,
    frequencyDays: campaign.frequencyDays,
    maxPerSession: campaign.maxPerSession,
    startAt: campaign.startAt,
    endAt: campaign.endAt,
    priority: campaign.priority,
    status: campaign.status,
  };
}

export function campaignToPublic(
  campaign: EngagementCampaign,
  locale: Locale,
): PublicEngagementCampaign {
  const headline =
    locale === "fr" ? campaign.headlineFr || campaign.headlineEn : campaign.headlineEn;
  const description =
    locale === "fr"
      ? campaign.descriptionFr || campaign.descriptionEn
      : campaign.descriptionEn;
  const ctaLabel =
    locale === "fr" ? campaign.ctaLabelFr || campaign.ctaLabelEn : campaign.ctaLabelEn;

  return {
    id: campaign.id,
    interactionType:
      campaign.interactionType as EngagementInteractionType,
    triggerType: campaign.triggerType as EngagementTriggerType,
    headline,
    description: description || null,
    ctaLabel: ctaLabel || null,
    ctaAction: (["NONE", "OPEN_CHAT", "OPEN_CONSULTANT", "NAVIGATE", "START_QUESTION_FLOW"].includes(
      campaign.ctaAction,
    )
      ? campaign.ctaAction
      : "NONE") as PublicEngagementCampaign["ctaAction"],
    ctaHref: safeNavigationHref(campaign.ctaHref),
    chatMode: campaign.chatMode || null,
    questionFlow: jsonQuestionFlow(campaign.questionFlow),
    delaySeconds: campaign.delaySeconds,
    scrollThreshold: campaign.scrollThreshold,
    minPagesViewed: campaign.minPagesViewed,
    timeOnPageSeconds: campaign.timeOnPageSeconds,
    frequencyDays: campaign.frequencyDays,
    priority: campaign.priority,
    maxPerSession: campaign.maxPerSession,
  };
}

export function campaignToEditorValue(
  campaign: EngagementCampaign,
): EngagementCampaignInput {
  const flow = jsonQuestionFlow(campaign.questionFlow);
  const headlineFr = campaign.headlineFr || undefined;
  const descriptionFr = campaign.descriptionFr || undefined;
  const ctaLabelFr = campaign.ctaLabelFr || undefined;
  return {
    name: campaign.name,
    interactionType: campaign.interactionType as EngagementInteractionType,
    headline: { en: campaign.headlineEn, fr: headlineFr },
    description: campaign.descriptionEn
      ? { en: campaign.descriptionEn, fr: descriptionFr }
      : undefined,
    triggerType: campaign.triggerType as EngagementTriggerType,
    triggerConfig:
      (campaign.triggerConfig as EngagementCampaignInput["triggerConfig"]) ??
      undefined,
    pageIncludePatterns: jsonStringArray(campaign.pageIncludePatterns),
    pageExcludePatterns: jsonStringArray(campaign.pageExcludePatterns),
    deviceTargeting: jsonDeviceTargeting(campaign.deviceTargeting),
    localeTargeting: jsonStringArray(campaign.localeTargeting).filter(
      (item): item is "en" | "fr" => item === "en" || item === "fr",
    ),
    visitorTargeting:
      campaign.visitorTargeting as EngagementVisitorTargeting,
    delaySeconds: campaign.delaySeconds,
    scrollThreshold: campaign.scrollThreshold,
    minPagesViewed: campaign.minPagesViewed,
    timeOnPageSeconds: campaign.timeOnPageSeconds,
    frequencyDays: campaign.frequencyDays,
    maxPerSession: campaign.maxPerSession,
    startAt: campaign.startAt ? campaign.startAt.toISOString() : null,
    endAt: campaign.endAt ? campaign.endAt.toISOString() : null,
    priority: campaign.priority,
    status: campaign.status as EngagementCampaignInput["status"],
    ctaLabel: campaign.ctaLabelEn
      ? { en: campaign.ctaLabelEn, fr: ctaLabelFr }
      : undefined,
    ctaAction: campaign.ctaAction as EngagementCampaignInput["ctaAction"],
    ctaHref: campaign.ctaHref || "",
    chatMode: (campaign.chatMode as EngagementCampaignInput["chatMode"]) || "",
    questionFlow:
      (flow as unknown as EngagementCampaignInput["questionFlow"]) ?? undefined,
  };
}

export function campaignInputToData(
  input: EngagementCampaignInput,
): Prisma.EngagementCampaignUncheckedCreateInput {
  return {
    name: input.name,
    interactionType: input.interactionType,
    headlineEn: input.headline.en,
    headlineFr: input.headline.fr || null,
    descriptionEn: input.description?.en || null,
    descriptionFr: input.description?.fr || null,
    triggerType: input.triggerType,
    triggerConfig: input.triggerConfig
      ? (input.triggerConfig as Prisma.InputJsonValue)
      : undefined,
    pageIncludePatterns: input.pageIncludePatterns,
    pageExcludePatterns: input.pageExcludePatterns,
    deviceTargeting: input.deviceTargeting,
    localeTargeting: input.localeTargeting,
    visitorTargeting: input.visitorTargeting,
    delaySeconds: input.delaySeconds,
    scrollThreshold: input.scrollThreshold,
    minPagesViewed: input.minPagesViewed,
    timeOnPageSeconds: input.timeOnPageSeconds,
    frequencyDays: input.frequencyDays,
    maxPerSession: input.maxPerSession,
    startAt: input.startAt ? new Date(input.startAt) : null,
    endAt: input.endAt ? new Date(input.endAt) : null,
    priority: input.priority,
    status: input.status,
    ctaLabelEn: input.ctaLabel?.en || null,
    ctaLabelFr: input.ctaLabel?.fr || null,
    ctaAction: input.ctaAction,
    ctaHref: input.ctaHref || null,
    chatMode: input.chatMode || null,
    questionFlow: input.questionFlow
      ? (input.questionFlow as unknown as Prisma.InputJsonValue)
      : undefined,
  };
}

// ─── Active campaigns for the public site ────────────────────────────────────

export async function getActiveCampaigns(
  prisma: PrismaClient | null,
): Promise<EngagementCampaign[]> {
  if (!prisma) return [];
  if (campaignsCache && campaignsCache.expiresAt > Date.now()) {
    return campaignsCache.value;
  }
  try {
    const campaigns = await prisma.engagementCampaign.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
      take: 100,
    });
    campaignsCache = { value: campaigns, expiresAt: Date.now() + CACHE_TTL_MS };
    return campaigns;
  } catch {
    return [];
  }
}

export type PublicConfigInput = {
  path: string;
  locale: Locale;
  device: EngagementDevice;
  visitorKey?: string | null;
  sessionId?: string | null;
  isReturning: boolean;
  now?: Date;
};

async function loadFrequencyStates(
  prisma: PrismaClient,
  input: { visitorKey: string; sessionId?: string | null; now: Date },
): Promise<Map<string, FrequencyState>> {
  const states = new Map<string, FrequencyState>();
  try {
    const [byVisitor, bySession] = await Promise.all([
      prisma.engagementEvent.groupBy({
        by: ["campaignId"],
        where: {
          visitorKey: input.visitorKey,
          eventType: "IMPRESSION",
          createdAt: { gte: new Date(input.now.getTime() - 366 * 24 * 60 * 60 * 1000) },
          campaignId: { not: null },
        },
        _max: { createdAt: true },
      }),
      input.sessionId
        ? prisma.engagementEvent.groupBy({
            by: ["campaignId"],
            where: {
              sessionId: input.sessionId,
              eventType: "IMPRESSION",
              campaignId: { not: null },
            },
            _count: { _all: true },
          })
        : Promise.resolve([]),
    ]);

    for (const row of byVisitor) {
      if (!row.campaignId) continue;
      states.set(row.campaignId, {
        lastShownAt: row._max.createdAt?.getTime() ?? null,
        shownThisSession: 0,
      });
    }
    for (const row of bySession) {
      if (!row.campaignId) continue;
      const existing = states.get(row.campaignId) ?? {
        lastShownAt: null,
        shownThisSession: 0,
      };
      existing.shownThisSession = row._count._all;
      states.set(row.campaignId, existing);
    }
  } catch {
    // Frequency falls back to client-side storage when the table is missing.
  }
  return states;
}

/**
 * Returns the campaigns that may be shown on this page for this visitor.
 * Trigger timing (delay, scroll, exit intent) is evaluated client-side; this
 * function applies path, locale, device, audience, date and frequency rules.
 */
export async function getPublicEngagementConfig(
  prisma: PrismaClient | null,
  input: PublicConfigInput,
): Promise<PublicEngagementConfig> {
  const now = input.now ?? new Date();
  const settings = await getEngagementSettings(prisma);
  const campaigns = await getActiveCampaigns(prisma);
  const frequencyStates =
    prisma && input.visitorKey
      ? await loadFrequencyStates(prisma, {
          visitorKey: input.visitorKey,
          sessionId: input.sessionId,
          now,
        })
      : new Map<string, FrequencyState>();

  const eligible = campaigns
    .filter(
      (campaign) =>
        settings.growthAgentEnabled ||
        (campaign.ctaAction !== "OPEN_CHAT" &&
          campaign.ctaAction !== "OPEN_CONSULTANT"),
    )
    .map(campaignToRule)
    .filter((campaign) =>
      isFeatureEnabledForInteraction(
        settings,
        campaign.interactionType,
      ),
    )
    .filter((campaign) =>
      matchesTargeting(campaign, {
        path: input.path,
        locale: input.locale,
        device: input.device,
        isReturning: input.isReturning,
        now,
      }),
    )
    .filter(
      (campaign) =>
        !isFrequencyBlocked(
          campaign,
          frequencyStates.get(campaign.id) ?? { shownThisSession: 0 },
          now,
        ),
    );

  const allowedIds = new Set(eligible.map((campaign) => campaign.id));
  const publicCampaigns = campaigns
    .filter((campaign) => allowedIds.has(campaign.id))
    .map((campaign) => campaignToPublic(campaign, input.locale))
    .sort((a, b) => b.priority - a.priority);

  return {
    settings,
    campaigns: publicCampaigns,
    visitor: {
      visitorKey: input.visitorKey ?? null,
      sessionId: input.sessionId ?? null,
      isReturning: input.isReturning,
      device: input.device,
      locale: input.locale,
    },
  };
}

// ─── Event ingestion ────────────────────────────────────────────────────────

const KNOWN_EVENT_TYPES = new Set<string>(ENGAGEMENT_EVENT_TYPES);

export type RecordEventsInput = {
  sessionId: string;
  visitorKey?: string | null;
  locale?: string | null;
  device?: string | null;
  pagePath?: string | null;
  events: Array<{
    campaignId?: string;
    eventType: EngagementEventType;
    metadata?: Record<string, string | number | boolean>;
    dedupeKey?: string;
  }>;
};

export async function recordEngagementEvents(
  prisma: PrismaClient | null,
  input: RecordEventsInput,
): Promise<{ accepted: number; skipped: number }> {
  if (!prisma) return { accepted: 0, skipped: input.events.length };

  const campaignIds = [
    ...new Set(
      input.events
        .map((event) => event.campaignId)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const knownCampaigns = new Set<string>();
  if (campaignIds.length > 0) {
    try {
      const rows = await prisma.engagementCampaign.findMany({
        where: { id: { in: campaignIds }, status: { in: ["ACTIVE", "PAUSED"] } },
        select: { id: true },
      });
      rows.forEach((row) => knownCampaigns.add(row.id));
    } catch {
      return { accepted: 0, skipped: input.events.length };
    }
  }

  const counters = {
    impressions: 0,
    dismissals: 0,
    conversationsStarted: 0,
    formsSubmitted: 0,
  };
  let accepted = 0;
  let skipped = 0;

  for (const event of input.events) {
    if (!KNOWN_EVENT_TYPES.has(event.eventType)) {
      skipped += 1;
      continue;
    }
    if (event.campaignId && !knownCampaigns.has(event.campaignId)) {
      skipped += 1;
      continue;
    }
    try {
      await prisma.engagementEvent.create({
        data: {
          campaignId: event.campaignId ?? null,
          eventType: event.eventType,
          sessionId: input.sessionId,
          visitorKey: input.visitorKey || null,
          pagePath: input.pagePath || null,
          locale: input.locale || null,
          device: input.device || null,
          metadata: event.metadata
            ? (event.metadata as Prisma.InputJsonValue)
            : undefined,
          // Namespace client keys by session so one visitor can never block
          // another visitor's dedupe key.
          dedupeKey: event.dedupeKey
            ? `${input.sessionId}:${event.dedupeKey}`.slice(0, 160)
            : null,
        },
      });
      accepted += 1;
      if (event.eventType === "IMPRESSION") counters.impressions += 1;
      if (event.eventType === "DISMISSAL") counters.dismissals += 1;
      if (event.eventType === "CHAT_OPENED") counters.conversationsStarted += 1;
      if (event.eventType === "LEAD_SUBMITTED") counters.formsSubmitted += 1;
    } catch {
      // Unique dedupeKey violations are expected retries, not errors.
      skipped += 1;
    }
  }

  if (input.visitorKey) {
    try {
      const existing = await prisma.visitorEngagement.findUnique({
        where: { visitorKey: input.visitorKey },
        select: { sessionId: true },
      });
      const newSession = Boolean(
        existing && existing.sessionId && existing.sessionId !== input.sessionId,
      );
      await prisma.visitorEngagement.upsert({
        where: { visitorKey: input.visitorKey },
        update: {
          sessionId: input.sessionId,
          locale: input.locale || undefined,
          device: input.device || undefined,
          lastPath: input.pagePath || undefined,
          lastSeenAt: new Date(),
          lastEngagedAt:
            accepted > 0 && (counters.conversationsStarted > 0 || counters.formsSubmitted > 0)
              ? new Date()
              : undefined,
          visitCount: newSession ? { increment: 1 } : undefined,
          impressions: counters.impressions
            ? { increment: counters.impressions }
            : undefined,
          dismissals: counters.dismissals
            ? { increment: counters.dismissals }
            : undefined,
          conversationsStarted: counters.conversationsStarted
            ? { increment: counters.conversationsStarted }
            : undefined,
          formsSubmitted: counters.formsSubmitted
            ? { increment: counters.formsSubmitted }
            : undefined,
        },
        create: {
          visitorKey: input.visitorKey,
          sessionId: input.sessionId,
          locale: input.locale || null,
          device: input.device || null,
          firstPath: input.pagePath || null,
          lastPath: input.pagePath || null,
          impressions: counters.impressions,
          dismissals: counters.dismissals,
          conversationsStarted: counters.conversationsStarted,
          formsSubmitted: counters.formsSubmitted,
        },
      });
    } catch {
      // Visitor summary is best-effort; events remain the source of truth.
    }
  }

  return { accepted, skipped };
}

// ─── Structured responses ───────────────────────────────────────────────────

export async function recordEngagementResponse(
  prisma: PrismaClient | null,
  input: {
    campaignId: string;
    sessionId: string;
    visitorKey?: string | null;
    conversationId?: string | null;
    pagePath?: string | null;
    locale?: string | null;
    answers: Array<{ stepId: string; question?: string; answer: string | string[] }>;
    completed: boolean;
  },
): Promise<string | null> {
  if (!prisma) return null;
  try {
    const campaign = await prisma.engagementCampaign.findUnique({
      where: { id: input.campaignId },
      select: { id: true, status: true },
    });
    if (!campaign || campaign.status === "ARCHIVED") return null;

    // A conversation id supplied by the client is only accepted when it
    // belongs to the same browser session; otherwise it is dropped so an
    // anonymous response can never be attached to someone else's chat.
    let conversationId = input.conversationId || null;
    if (conversationId) {
      const conversation = await prisma.aIConversation
        .findUnique({
          where: { id: conversationId },
          select: { sessionId: true },
        })
        .catch(() => null);
      if (!conversation || conversation.sessionId !== input.sessionId) {
        conversationId = null;
      }
    }

    const response = await prisma.engagementResponse.create({
      data: {
        campaignId: campaign.id,
        sessionId: input.sessionId,
        visitorKey: input.visitorKey || null,
        conversationId,
        pagePath: input.pagePath || null,
        locale: input.locale || null,
        answers: input.answers as unknown as Prisma.InputJsonValue,
        completed: input.completed,
      },
    });

    await prisma.engagementEvent
      .create({
        data: {
          campaignId: campaign.id,
          eventType: "RESPONSE_COMPLETED",
          sessionId: input.sessionId,
          visitorKey: input.visitorKey || null,
          pagePath: input.pagePath || null,
          locale: input.locale || null,
          metadata: { responseId: response.id },
          dedupeKey: `response:${response.id}`,
        },
      })
      .catch(() => {});

    return response.id;
  } catch {
    return null;
  }
}

// ─── Admin helpers ─────────────────────────────────────────────────────────

export async function listEngagementCampaigns(
  prisma: PrismaClient,
): Promise<EngagementCampaign[]> {
  return prisma.engagementCampaign.findMany({
    orderBy: [{ status: "asc" }, { priority: "desc" }, { updatedAt: "desc" }],
    take: 200,
  });
}

export async function getEngagementCampaign(
  prisma: PrismaClient,
  id: string,
): Promise<EngagementCampaign | null> {
  return prisma.engagementCampaign.findUnique({ where: { id } });
}

export async function createEngagementCampaign(
  prisma: PrismaClient,
  input: EngagementCampaignInput,
  adminId: string,
): Promise<EngagementCampaign> {
  const campaign = await prisma.engagementCampaign.create({
    data: {
      ...campaignInputToData(input),
      createdById: adminId,
    },
  });
  invalidateEngagementCache();
  return campaign;
}

export async function updateEngagementCampaign(
  prisma: PrismaClient,
  id: string,
  input: EngagementCampaignInput,
): Promise<EngagementCampaign> {
  const campaign = await prisma.engagementCampaign.update({
    where: { id },
    data: campaignInputToData(input),
  });
  invalidateEngagementCache();
  return campaign;
}

export async function setEngagementCampaignStatus(
  prisma: PrismaClient,
  id: string,
  status: "DRAFT" | "ACTIVE" | "PAUSED" | "ARCHIVED",
): Promise<EngagementCampaign> {
  const campaign = await prisma.engagementCampaign.update({
    where: { id },
    data: { status },
  });
  invalidateEngagementCache();
  return campaign;
}

export async function duplicateEngagementCampaign(
  prisma: PrismaClient,
  id: string,
  adminId: string,
): Promise<EngagementCampaign | null> {
  const source = await prisma.engagementCampaign.findUnique({ where: { id } });
  if (!source) return null;
  const input = campaignToEditorValue(source);
  const copy = await prisma.engagementCampaign.create({
    data: {
      ...campaignInputToData(input),
      name: `${source.name} (copy)`.slice(0, 120),
      status: "DRAFT",
      createdById: adminId,
    },
  });
  invalidateEngagementCache();
  return copy;
}

export { localizedToJson };
