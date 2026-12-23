import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { AI_CONFIG } from "@/lib/ai/config";
import { hashIp } from "@/lib/ai/ip-hash";
import {
  estimateTokens,
  estimateRequestTokens,
  estimateCost,
} from "@/lib/ai/token-estimation";
import { TECHIA_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import {
  ENGAGEMENT_MODE_CONFIG,
  buildEntryContextInstruction,
  buildModeInstructions,
  isAcademyMode,
  normalizeEngagementMode,
} from "@/lib/ai/modes";
import {
  buildServiceKnowledgeContext,
  inferServiceSlugFromPath,
  isAcademyRelatedMessage,
  resolveServiceKnowledge,
} from "@/lib/ai/service-knowledge";
import { scoreLead } from "@/lib/ai/lead-scoring";
import { getEngagementSettings } from "@/lib/engagement/service";
import { buildAcademyCatalogContext } from "@/lib/ai/academy-catalog-context";
import {
  resolveAcademyRecommendation,
  resolveAcademyRecommendationRef,
} from "@/lib/ai/academy-recommendation";
import {
  buildCheckoutMessage,
  isPurchaseIntent,
  messageMentionsCheckout,
  stripRecommendationMarkers,
  type RecommendationRef,
} from "@/lib/ai/recommendation";
import { getPublicAppPath } from "@/lib/site-routes";
import { requestIp } from "@/lib/rate-limit";
import {
  notifyAdminOfAILead,
  notifyAdminOfAIDemoRequest,
} from "@/lib/ai/notifications";
import { getErrorMessage, isPrismaSchemaDriftError } from "@/lib/prisma-errors";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface OpenAIChatResponse {
  choices: Array<{
    message: { content: string | null };
    finish_reason: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

interface OpenAIErrorResponse {
  error?: {
    message?: string;
    type?: string;
    param?: string | null;
    code?: string | null;
  };
}

interface SaveLeadPayload {
  name?: string;
  email?: string;
  phone?: string;
  companyName?: string;
  industry?: string;
  serviceInterest: string;
  budgetRange?: string;
  timeline?: string;
  projectSummary: string;
  leadScore: "HOT" | "WARM" | "COLD";
  contactConsent?: boolean;
  marketingConsent?: boolean;
}

interface ClientEngagementContext {
  campaignId?: string;
  campaignName?: string;
  entrySource?: string;
  triggerType?: string;
  sourceUrl?: string;
  referrer?: string;
  mode?: string;
  visitorKey?: string;
}

interface OwnedConversation {
  id: string;
  sessionId: string;
  messageCount: number;
  campaignId: string | null;
  campaignName: string | null;
  triggerType: string | null;
  entrySource: string | null;
  visitorKey: string | null;
  engagementMode: string | null;
  pagePath: string | null;
  serviceSlug: string | null;
}

interface SaveDemoRequestPayload {
  demoType: string;
  name?: string;
  email?: string;
  phone?: string;
  companyName?: string;
  preferredDate?: string;
  preferredContactMethod?: string;
  notes?: string;
}

const AI_STORAGE_OBJECTS = [
  "AIConversation",
  "AIMessage",
  "AILead",
  "AIDemoRequest",
  "AIUsage",
  "AIAbuseEvent",
  "EngagementCampaign",
  "EngagementEvent",
  "CampaignConversion",
  "VisitorEngagement",
] as const;

const OPENAI_RATE_LIMIT_BACKOFF_MS = 60_000;
const OPENAI_QUOTA_BACKOFF_MS = 30 * 60_000;

let openAIUnavailableUntil = 0;
let openAIUnavailableReason: "quota" | "rate_limit" | null = null;
let aiStorageUnavailableLogged = false;

class OpenAIProviderError extends Error {
  kind: "quota" | "rate_limit" | "config" | "api";
  status?: number;
  code?: string | null;

  constructor(
    kind: "quota" | "rate_limit" | "config" | "api",
    message: string,
    status?: number,
    code?: string | null,
  ) {
    super(message);
    this.name = "OpenAIProviderError";
    this.kind = kind;
    this.status = status;
    this.code = code;
  }
}

// ─── OpenAI via native fetch (no SDK dependency) ───────────────────────────────

async function callOpenAI(
  messages: Array<{ role: string; content: string }>,
  maxOutputTokens: number = AI_CONFIG.maxOutputTokens,
): Promise<{ content: string; inputTokens: number; outputTokens: number }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new OpenAIProviderError("config", "OPENAI_API_KEY is not configured");
  }
  if (openAIUnavailableUntil > Date.now() && openAIUnavailableReason) {
    throw new OpenAIProviderError(
      openAIUnavailableReason,
      `OpenAI provider temporarily unavailable: ${openAIUnavailableReason}`,
    );
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: AI_CONFIG.model,
      messages,
      max_tokens: maxOutputTokens,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "unknown error");
    let parsed: OpenAIErrorResponse | null = null;

    try {
      parsed = JSON.parse(errText) as OpenAIErrorResponse;
    } catch {
      parsed = null;
    }

    const providerMessage =
      parsed?.error?.message || errText || "unknown error";
    const providerCode = parsed?.error?.code ?? null;

    if (response.status === 429 && providerCode === "insufficient_quota") {
      openAIUnavailableUntil = Date.now() + OPENAI_QUOTA_BACKOFF_MS;
      openAIUnavailableReason = "quota";
      throw new OpenAIProviderError(
        "quota",
        providerMessage,
        response.status,
        providerCode,
      );
    }

    if (response.status === 429) {
      openAIUnavailableUntil = Date.now() + OPENAI_RATE_LIMIT_BACKOFF_MS;
      openAIUnavailableReason = "rate_limit";
      throw new OpenAIProviderError(
        "rate_limit",
        providerMessage,
        response.status,
        providerCode,
      );
    }

    throw new OpenAIProviderError(
      "api",
      providerMessage,
      response.status,
      providerCode,
    );
  }

  const data = (await response.json()) as OpenAIChatResponse;
  openAIUnavailableUntil = 0;
  openAIUnavailableReason = null;
  const content = data.choices[0]?.message?.content?.trim() ?? "";
  const inputTokens = data.usage?.prompt_tokens ?? 0;
  const outputTokens = data.usage?.completion_tokens ?? estimateTokens(content);

  return { content, inputTokens, outputTokens };
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function friendlyError(message: string, status = 200): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

type PrismaClient = NonNullable<ReturnType<typeof getPrisma>>;

function readRecommendationRef(value: unknown): RecommendationRef | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  const type =
    candidate.type === "pack"
      ? "pack"
      : candidate.type === "course"
        ? "course"
        : null;
  const slug =
    typeof candidate.slug === "string"
      ? candidate.slug.trim().slice(0, 120)
      : "";
  if (!type || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(slug)) return null;
  return { type, slug };
}

function buildRecommendationContext(
  active: RecommendationRef | null,
  leadCaptured: boolean,
) {
  const leadStatus = leadCaptured
    ? "LEAD DETAILS: already saved. Do not ask for name or email again; direct the visitor to secure checkout."
    : "LEAD DETAILS: not saved yet. Do not ask for name or email in the chat. When the visitor is ready to buy, tell them to complete the short secure form that the interface shows, then the interface takes them to checkout.";

  if (!active) {
    return `${leadStatus}\nCURRENT RECOMMENDATION: none yet. Recommend a specific published item from the catalog when appropriate.`;
  }

  return `${leadStatus}
CURRENT RECOMMENDATION: ${active.type} “${active.slug}”.
- Stay with this item when the visitor confirms, asks to continue, or signals they are ready to buy.
- Do not restart discovery or switch items unless the visitor explicitly asks for a different recommendation.
- Product page: ${getPublicAppPath(`/courses/${active.slug}`)}
- Use the matching checkout_url from the catalog for this exact item.`;
}

function isAIStorageUnavailableError(error: unknown): boolean {
  return isPrismaSchemaDriftError(error, [...AI_STORAGE_OBJECTS]);
}

function logAIStorageIssue(label: string, error: unknown) {
  if (aiStorageUnavailableLogged) return;
  aiStorageUnavailableLogged = true;
  console.warn(`[ai-agent] ${label}`, getErrorMessage(error));
}

function getProviderUnavailableMessage(error: unknown): string {
  if (error instanceof OpenAIProviderError) {
    if (error.kind === "quota") {
      return "The AI assistant is temporarily offline while we restore service capacity. Please try again later or contact teChia directly.";
    }

    if (error.kind === "rate_limit") {
      return "The AI assistant is handling a high volume of requests right now. Please try again in a moment or contact teChia directly.";
    }
  }

  return "The AI assistant is temporarily unavailable. Please try again later or contact teChia directly.";
}

async function logAbuseEvent(
  prisma: PrismaClient | null,
  data: {
    ipHash?: string;
    sessionId?: string;
    reason: string;
    metadata?: Record<string, unknown>;
  },
) {
  if (!prisma) return;
  try {
    await prisma.aIAbuseEvent.create({
      data: {
        ipHash: data.ipHash,
        sessionId: data.sessionId,
        reason: data.reason,
        metadata: data.metadata
          ? (data.metadata as import("@prisma/client").Prisma.InputJsonValue)
          : {},
      },
    });
  } catch (err) {
    if (!isAIStorageUnavailableError(err)) {
      console.error("[ai-agent] abuse_event_save_failed", getErrorMessage(err));
    }
  }
}

async function getDailyTokenUsage(
  prisma: PrismaClient | null,
): Promise<number> {
  if (!prisma) return 0;
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const result = await prisma.aIUsage.aggregate({
      _sum: { totalTokens: true },
      where: { requestType: "PUBLIC_AGENT", createdAt: { gte: startOfDay } },
    });
    return result._sum.totalTokens ?? 0;
  } catch {
    return 0;
  }
}

async function getSessionDailyCount(
  prisma: PrismaClient | null,
  sessionId: string,
): Promise<number> {
  if (!prisma) return 0;
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    return await prisma.aIUsage.count({
      where: {
        sessionId,
        requestType: "PUBLIC_AGENT",
        createdAt: { gte: startOfDay },
      },
    });
  } catch {
    return 0;
  }
}

async function getIpDailyCount(
  prisma: PrismaClient | null,
  ipHash: string,
): Promise<number> {
  if (!prisma) return 0;
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    return await prisma.aIUsage.count({
      where: {
        ipHash,
        requestType: "PUBLIC_AGENT",
        createdAt: { gte: startOfDay },
      },
    });
  } catch {
    return 0;
  }
}

function cleanText(value: unknown, max = 300): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function cleanMultiline(value: unknown, max = 2000): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);
}

function readEngagementContext(value: unknown): ClientEngagementContext {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const raw = value as Record<string, unknown>;
  return {
    campaignId: cleanText(raw.campaignId, 64) || undefined,
    campaignName: cleanText(raw.campaignName, 120) || undefined,
    entrySource: cleanText(raw.entrySource, 60) || undefined,
    triggerType: cleanText(raw.triggerType, 40) || undefined,
    sourceUrl: cleanText(raw.sourceUrl, 300) || undefined,
    referrer: cleanText(raw.referrer, 300) || undefined,
    mode: cleanText(raw.mode, 40) || undefined,
    visitorKey: cleanText(raw.visitorKey, 64) || undefined,
  };
}

function safeUrl(value: string | undefined | null): string | null {
  if (!value) return null;
  const trimmed = value.trim().slice(0, 300);
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return `${url.origin}${url.pathname}${url.search}`.slice(0, 300);
    }
  } catch {
    return null;
  }
  return null;
}

async function getOwnedConversation(
  prisma: PrismaClient | null,
  conversationId: string | null,
  sessionId: string | null,
): Promise<OwnedConversation | null> {
  if (!prisma || !conversationId || !sessionId) return null;
  try {
    const conv = await prisma.aIConversation.findUnique({
      where: { id: conversationId },
      select: {
        id: true,
        sessionId: true,
        messageCount: true,
        campaignId: true,
        campaignName: true,
        triggerType: true,
        entrySource: true,
        visitorKey: true,
        engagementMode: true,
        pagePath: true,
        serviceSlug: true,
      },
    });
    // A conversation belongs to the browser session that created it. A
    // mismatched session must never read or extend someone else's history.
    if (!conv || conv.sessionId !== sessionId) return null;
    return conv;
  } catch {
    return null;
  }
}

async function resolveAttributionCampaign(
  prisma: PrismaClient | null,
  campaignId: string | null | undefined,
): Promise<{ id: string; name: string } | null> {
  if (!prisma || !campaignId) return null;
  try {
    const campaign = await prisma.engagementCampaign.findUnique({
      where: { id: campaignId },
      select: { id: true, name: true, status: true },
    });
    if (!campaign || campaign.status === "ARCHIVED") return null;
    return { id: campaign.id, name: campaign.name };
  } catch {
    return null;
  }
}

async function recordLeadConversion(
  prisma: PrismaClient | null,
  data: {
    campaignId: string | null;
    leadId: string | null;
    conversationId: string | null;
    sessionId: string | null;
    sourceUrl: string | null;
    locale: string;
    visitorKey: string | null;
  },
) {
  if (!prisma || !data.campaignId || !data.leadId) return;
  const campaign = await resolveAttributionCampaign(prisma, data.campaignId);
  if (!campaign) return;

  try {
    await prisma.campaignConversion.upsert({
      where: {
        campaignId_leadId_conversionType: {
          campaignId: campaign.id,
          leadId: data.leadId,
          conversionType: "LEAD_SUBMITTED",
        },
      },
      update: {},
      create: {
        campaignId: campaign.id,
        leadId: data.leadId,
        conversationId: data.conversationId,
        conversionType: "LEAD_SUBMITTED",
        sourceUrl: data.sourceUrl,
        locale: data.locale,
        verified: true,
        metadata: { channel: "AI_GROWTH_AGENT" },
      },
    });
  } catch (err) {
    if (!isAIStorageUnavailableError(err)) {
      console.error(
        "[ai-agent] campaign_conversion_save_failed",
        getErrorMessage(err),
      );
    }
  }

  if (data.leadId && data.sessionId) {
    try {
      await prisma.engagementEvent.create({
        data: {
          campaignId: campaign.id,
          eventType: "LEAD_SUBMITTED",
          sessionId: data.sessionId,
          visitorKey: data.visitorKey,
          pagePath: data.sourceUrl,
          locale: data.locale,
          metadata: { leadId: data.leadId },
          dedupeKey: `lead_submitted:${data.leadId}`,
        },
      });
    } catch (err) {
      if (!isAIStorageUnavailableError(err)) {
        console.error(
          "[ai-agent] engagement_lead_event_failed",
          getErrorMessage(err),
        );
      }
    }
  }
}

function buildContextMessages(
  history: ChatMessage[],
  summary: string | null,
  maxHistory = 6,
): ChatMessage[] {
  const recent = history.slice(-maxHistory);
  if (summary && history.length > maxHistory) {
    return [
      { role: "assistant", content: `[Conversation summary: ${summary}]` },
      ...recent,
    ];
  }
  return recent;
}

// ─── POST /api/ai/techia-agent ─────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const ip = requestIp(request.headers);
  const ipHash = hashIp(ip);
  const prisma = getPrisma();

  // 1. Check agent enabled (environment kill switch + admin feature flag)
  if (!AI_CONFIG.enabled) {
    await logAbuseEvent(prisma, { ipHash, reason: "AI_AGENT_DISABLED" });
    return friendlyError(
      "The AI assistant is temporarily unavailable. Please contact teChia directly.",
    );
  }
  const engagementSettings = await getEngagementSettings(prisma);
  if (!engagementSettings.growthAgentEnabled) {
    await logAbuseEvent(prisma, { ipHash, reason: "AI_AGENT_DISABLED" });
    return friendlyError(
      "The AI assistant is temporarily unavailable. Please contact teChia directly.",
    );
  }

  // 2. Parse body safely
  let body: Record<string, unknown> | null = null;
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 32_000) {
      await logAbuseEvent(prisma, {
        ipHash,
        reason: "INVALID_REQUEST",
        metadata: { contentLength },
      });
      return friendlyError(
        "Your message is too long. Please shorten it and try again.",
      );
    }
    body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return friendlyError("Invalid request format.");
    }
  } catch {
    return friendlyError("Invalid request format.");
  }

  const userMessage =
    typeof body.message === "string" ? body.message.trim() : "";
  const sessionId =
    typeof body.sessionId === "string" ? body.sessionId.slice(0, 64) : "";
  const requestedConversationId =
    typeof body.conversationId === "string"
      ? body.conversationId.slice(0, 64)
      : null;
  const pagePath =
    typeof body.pagePath === "string" ? body.pagePath.slice(0, 256) : "";
  const pageTitle =
    typeof body.pageTitle === "string" ? body.pageTitle.slice(0, 200) : "";
  const requestLocale = body.locale === "fr" ? "fr" : "en";
  const mode = normalizeEngagementMode(body.mode);
  const requestedServiceSlug =
    typeof body.serviceSlug === "string" ? body.serviceSlug.slice(0, 80) : "";
  const clientEngagement = readEngagementContext(body.engagement);
  const visitorKey =
    cleanText(body.visitorKey, 64) || clientEngagement.visitorKey || "";
  const activeRecommendation = readRecommendationRef(body.activeRecommendation);
  const leadCaptured = body.leadCaptured === true;
  const history: ChatMessage[] = Array.isArray(body.history)
    ? (body.history as unknown[])
        .filter(
          (m): m is ChatMessage =>
            typeof m === "object" &&
            m !== null &&
            ((m as ChatMessage).role === "user" ||
              (m as ChatMessage).role === "assistant") &&
            typeof (m as ChatMessage).content === "string",
        )
        .slice(-8)
    : [];

  // 3. Validate message
  if (!userMessage) {
    await logAbuseEvent(prisma, { ipHash, sessionId, reason: "EMPTY_MESSAGE" });
    return friendlyError("Please enter a message.");
  }
  if (userMessage.length > AI_CONFIG.maxUserMessageChars) {
    await logAbuseEvent(prisma, {
      ipHash,
      sessionId,
      reason: "MESSAGE_TOO_LONG",
      metadata: { length: userMessage.length },
    });
    return friendlyError(
      "Your message is too long. Please shorten it and try again.",
    );
  }
  if (!sessionId) {
    return friendlyError("Invalid session. Please refresh the page.");
  }

  // 4. Rate limit checks
  const [sessionCount, ipCount] = await Promise.all([
    getSessionDailyCount(prisma, sessionId),
    getIpDailyCount(prisma, ipHash),
  ]);

  if (sessionCount >= AI_CONFIG.maxMessagesPerDay) {
    await logAbuseEvent(prisma, {
      ipHash,
      sessionId,
      reason: "SESSION_DAILY_LIMIT_REACHED",
      metadata: { count: sessionCount },
    });
    return friendlyError(
      "You've reached today's free AI assistant limit. Please contact teChia directly or try again tomorrow.",
    );
  }
  if (ipCount >= AI_CONFIG.maxMessagesPerIpPerDay) {
    await logAbuseEvent(prisma, {
      ipHash,
      sessionId,
      reason: "IP_DAILY_LIMIT_REACHED",
      metadata: { count: ipCount },
    });
    return friendlyError(
      "We're receiving too many AI requests from this network. Please try again later or contact teChia directly.",
    );
  }

  // 5. Conversation ownership + limit check. A conversation supplied by the
  // client is only reused when it belongs to this browser session; otherwise a
  // fresh conversation is started and no history is read from the other one.
  const ownedConversation = await getOwnedConversation(
    prisma,
    requestedConversationId,
    sessionId,
  );
  const conversationId = ownedConversation?.id ?? null;
  if (
    ownedConversation &&
    ownedConversation.messageCount >= AI_CONFIG.maxMessagesPerConversation * 2
  ) {
    await logAbuseEvent(prisma, {
      ipHash,
      sessionId,
      reason: "CONVERSATION_LIMIT_REACHED",
      metadata: { count: ownedConversation.messageCount },
    });
    return friendlyError(
      "This conversation has reached its message limit. Please start a new conversation or contact teChia directly.",
    );
  }

  // 6. Daily token budget check
  const dailyTokens = await getDailyTokenUsage(prisma);
  if (dailyTokens >= AI_CONFIG.dailyTokenBudget) {
    await logAbuseEvent(prisma, {
      ipHash,
      sessionId,
      reason: "DAILY_TOKEN_BUDGET_REACHED",
      metadata: { dailyTokens },
    });
    return friendlyError(
      "The AI assistant is temporarily unavailable due to high usage. Please contact teChia directly.",
    );
  }

  // 7. Build grounded, mode-aware context and estimate tokens before calling
  // OpenAI. Deterministic knowledge resolution happens here; no AI call is made
  // for page loads, popups or eligibility checks.
  const modeConfig = ENGAGEMENT_MODE_CONFIG[mode];
  const maxOutputTokens = Math.min(
    AI_CONFIG.maxOutputTokens,
    modeConfig.maxOutputTokens,
  );
  const newCampaign = ownedConversation
    ? null
    : await resolveAttributionCampaign(prisma, clientEngagement.campaignId);
  const contextMessages = buildContextMessages(
    history,
    null,
    modeConfig.maxHistory,
  );
  const resolvedServiceSlug =
    resolveServiceKnowledge(requestedServiceSlug)?.slug ??
    inferServiceSlugFromPath(pagePath);
  const resolvedService = resolveServiceKnowledge(resolvedServiceSlug);
  const academyRelated =
    isAcademyMode(mode) || isAcademyRelatedMessage(userMessage, pagePath);
  const academyCatalogContext = academyRelated
    ? await buildAcademyCatalogContext(requestLocale).catch(
        () => "Academy catalog is temporarily unavailable.",
      )
    : "";
  const serviceKnowledge = buildServiceKnowledgeContext({
    locale: requestLocale,
    message: userMessage,
    pagePath,
    serviceSlug: resolvedServiceSlug,
    mode,
    includeAcademy: academyRelated,
    maxServices: mode === "CONSULTANT" || mode === "SERVICE_DISCOVERY" ? 3 : 2,
  });
  const pageContext = pagePath.includes("/courses")
    ? "The visitor is currently on the courses/catalog page. Prioritize course and pack recommendations, include direct course/pack URLs, and guide them toward checkout when they are ready."
    : "";
  const recommendationContext = buildRecommendationContext(
    activeRecommendation,
    leadCaptured,
  );
  const entryContext = buildEntryContextInstruction({
    mode,
    entrySource: clientEngagement.entrySource,
    campaignName: ownedConversation?.campaignName ?? newCampaign?.name ?? null,
    triggerType: ownedConversation?.triggerType ?? clientEngagement.triggerType,
    pagePath,
    pageTitle,
    serviceSlug: resolvedService?.slug ?? null,
    serviceName: resolvedService
      ? requestLocale === "fr"
        ? resolvedService.name.fr
        : resolvedService.name.en
      : null,
    locale: requestLocale,
  });
  const modeInstructions = buildModeInstructions(mode, requestLocale);
  const systemPrompt = [
    TECHIA_SYSTEM_PROMPT,
    modeInstructions,
    entryContext,
    pageContext,
    recommendationContext,
    serviceKnowledge.context,
    academyCatalogContext,
  ]
    .filter(Boolean)
    .join("\n\n");
  const allMessages = [
    { role: "system", content: systemPrompt },
    ...contextMessages,
    { role: "user", content: userMessage },
  ];
  const estimatedInputTokens = estimateRequestTokens(
    allMessages as Array<{ role: string; content: string }>,
  );
  const estimatedTotal = estimatedInputTokens + maxOutputTokens;
  if (estimatedTotal + dailyTokens > AI_CONFIG.dailyTokenBudget * 1.05) {
    await logAbuseEvent(prisma, {
      ipHash,
      sessionId,
      reason: "ESTIMATED_REQUEST_TOO_LARGE",
      metadata: { estimatedTotal },
    });
    return friendlyError(
      "The AI assistant is temporarily unavailable due to high usage. Please contact teChia directly.",
    );
  }

  // 8. Get or create conversation. Attribution is validated server-side and
  // only stored on creation; existing conversations keep their first-touch
  // campaign so later messages cannot rewrite history.
  const attributionCampaignId =
    ownedConversation?.campaignId ?? newCampaign?.id ?? null;
  const entrySource = newCampaign
    ? clientEngagement.entrySource?.startsWith("ENGAGEMENT_")
      ? clientEngagement.entrySource
      : "ENGAGEMENT_CAMPAIGN"
    : mode;
  const triggerType = newCampaign ? clientEngagement.triggerType ?? null : null;
  let activeConversationId = conversationId;
  if (!activeConversationId && prisma) {
    try {
      const conv = await prisma.aIConversation.create({
        data: {
          sessionId,
          status: "ACTIVE",
          engagementMode: mode,
          entrySource,
          campaignId: newCampaign?.id ?? null,
          campaignName: newCampaign?.name ?? null,
          triggerType,
          visitorKey: visitorKey || null,
          serviceSlug: resolvedServiceSlug,
          pagePath: pagePath || null,
          pageTitle: pageTitle || null,
          sourcePage: pagePath || null,
        },
      });
      activeConversationId = conv.id;
    } catch (err) {
      if (isAIStorageUnavailableError(err)) {
        logAIStorageIssue("conversation_create_skipped", err);
      } else {
        console.error(
          "[ai-agent] conversation_create_failed",
          getErrorMessage(err),
        );
      }
    }
  }

  // 9. Call OpenAI
  let assistantMessage = "";
  let actualInputTokens = estimatedInputTokens;
  let actualOutputTokens = 0;

  try {
    const result = await callOpenAI(allMessages, maxOutputTokens);
    assistantMessage = result.content;
    if (result.inputTokens > 0) actualInputTokens = result.inputTokens;
    actualOutputTokens = result.outputTokens;
  } catch (err) {
    const errorMessage = getErrorMessage(err);
    if (
      err instanceof OpenAIProviderError &&
      (err.kind === "quota" || err.kind === "rate_limit")
    ) {
      console.warn("[ai-agent] openai_call_failed", errorMessage);
    } else {
      console.error("[ai-agent] openai_call_failed", errorMessage);
    }
    return friendlyError(getProviderUnavailableMessage(err), 503);
  }

  if (!assistantMessage) {
    return friendlyError(
      "The AI assistant did not return a response. Please try again.",
    );
  }

  const recommendation = await resolveAcademyRecommendation(
    prisma,
    requestLocale,
    assistantMessage,
    activeRecommendation,
  ).catch((err) => {
    console.error(
      "[ai-agent] recommendation_resolve_failed",
      getErrorMessage(err),
    );
    return null;
  });

  let finalMessage = stripRecommendationMarkers(assistantMessage);
  if (!finalMessage) {
    finalMessage = recommendation
      ? `I recommend ${recommendation.title}.`
      : "I’m ready to help — what would you like to do next?";
  }

  if (
    recommendation &&
    isPurchaseIntent(userMessage) &&
    !messageMentionsCheckout(finalMessage, recommendation)
  ) {
    finalMessage = `${finalMessage}\n\n${buildCheckoutMessage(
      recommendation,
      leadCaptured,
    )}`;
  }

  const totalTokens = actualInputTokens + actualOutputTokens;
  const cost = estimateCost(actualInputTokens, actualOutputTokens);

  // 10. Save conversation messages + usage (best-effort)
  if (prisma && activeConversationId) {
    try {
      await prisma.$transaction([
        prisma.aIMessage.create({
          data: {
            conversationId: activeConversationId,
            role: "user",
            content: userMessage,
          },
        }),
        prisma.aIMessage.create({
          data: {
            conversationId: activeConversationId,
            role: "assistant",
            content: finalMessage,
          },
        }),
        prisma.aIConversation.update({
          where: { id: activeConversationId },
          data: {
            messageCount: { increment: 2 },
            totalTokens: { increment: totalTokens },
          },
        }),
      ]);
    } catch (err) {
      if (isAIStorageUnavailableError(err)) {
        logAIStorageIssue("message_save_skipped", err);
      } else {
        console.error("[ai-agent] message_save_failed", getErrorMessage(err));
      }
    }
  }

  // 11. Save usage record
  if (prisma) {
    try {
      await prisma.aIUsage.create({
        data: {
          ipHash,
          sessionId,
          conversationId: activeConversationId,
          model: AI_CONFIG.model,
          inputTokens: actualInputTokens,
          outputTokens: actualOutputTokens,
          totalTokens,
          estimatedCost: cost,
          requestType: "PUBLIC_AGENT",
          engagementMode: mode,
          campaignId: attributionCampaignId,
        },
      });
    } catch (err) {
      if (isAIStorageUnavailableError(err)) {
        logAIStorageIssue("usage_save_skipped", err);
      } else {
        console.error("[ai-agent] usage_save_failed", getErrorMessage(err));
      }
    }
  }

  return NextResponse.json({
    message: finalMessage,
    conversationId: activeConversationId,
    recommendation,
    usage: {
      inputTokens: actualInputTokens,
      outputTokens: actualOutputTokens,
      totalTokens,
    },
  });
}

// ─── PUT /api/ai/techia-agent (Lead & Demo endpoints) ─────────────────────────

export async function PUT(request: NextRequest) {
  let body: Record<string, unknown> | null = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const action = typeof body?.action === "string" ? body.action : "";
  const prisma = getPrisma();
  const requestLocale = body?.locale === "fr" ? "fr" : "en";
  const recommendationRef = readRecommendationRef(body?.recommendation);

  if (action === "save_lead") {
    const data = body?.data as SaveLeadPayload | undefined;
    if (!data?.serviceInterest || !data?.projectSummary || !data?.leadScore) {
      return NextResponse.json(
        { error: "Missing required lead fields" },
        { status: 400 },
      );
    }
    const validScores: string[] = ["HOT", "WARM", "COLD"];
    if (!validScores.includes(data.leadScore)) {
      return NextResponse.json(
        { error: "Invalid lead score" },
        { status: 400 },
      );
    }

    const submittedEmail = cleanText(data.email, 160).toLowerCase();
    if (
      submittedEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(submittedEmail)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    const sessionId = cleanText(body?.sessionId, 64);
    const requestedConversationId = cleanText(body?.conversationId, 64);
    const ownedConversation = await getOwnedConversation(
      prisma,
      requestedConversationId || null,
      sessionId || null,
    );
    const conversationId = ownedConversation?.id ?? null;
    const clientEngagement = readEngagementContext(body?.engagement);
    const clientCampaign = ownedConversation
      ? null
      : await resolveAttributionCampaign(prisma, clientEngagement.campaignId);

    const attribution = {
      campaignId: ownedConversation?.campaignId ?? clientCampaign?.id ?? null,
      campaignName:
        ownedConversation?.campaignName ?? clientCampaign?.name ?? null,
      triggerType: ownedConversation?.triggerType ?? clientEngagement.triggerType ?? null,
      entryPoint: ownedConversation?.entrySource ?? clientEngagement.entrySource ?? null,
      visitorKey: ownedConversation?.visitorKey ?? clientEngagement.visitorKey ?? null,
      engagementMode: normalizeEngagementMode(
        ownedConversation?.engagementMode ?? body?.mode,
      ),
      sourceUrl:
        safeUrl(ownedConversation?.pagePath) ??
        safeUrl(clientEngagement.sourceUrl) ??
        null,
    };

    // Conversation text improves the score but is read only from a
    // conversation that belongs to this session.
    let conversationMessages: string[] = [];
    if (prisma && conversationId) {
      try {
        const rows = await prisma.aIMessage.findMany({
          where: { conversationId, role: "user" },
          orderBy: { createdAt: "desc" },
          take: 8,
          select: { content: true },
        });
        conversationMessages = rows.map((row) => row.content).reverse();
      } catch {
        conversationMessages = [];
      }
    }

    const rawServiceInterest = cleanText(data.serviceInterest, 160);
    const conversationService = resolveServiceKnowledge(
      ownedConversation?.serviceSlug,
    );
    const serviceInterest =
      (!rawServiceInterest ||
        /^(digital services|general|other)$/i.test(rawServiceInterest)) &&
      conversationService
        ? requestLocale === "fr"
          ? conversationService.name.fr
          : conversationService.name.en
        : rawServiceInterest || "General";
    // The client score is validated for shape but never trusted: the stored
    // score is recomputed from validated fields and stored evidence.
    const scoring = scoreLead({
      name: cleanText(data.name, 120),
      email: submittedEmail,
      phone: cleanText(data.phone, 40),
      companyName: cleanText(data.companyName, 160),
      industry: cleanText(data.industry, 120),
      serviceInterest,
      budgetRange: cleanText(data.budgetRange, 80),
      timeline: cleanText(data.timeline, 80),
      projectSummary: cleanMultiline(data.projectSummary, 2000),
      messages: conversationMessages,
      isCoursePurchase:
        /^course purchase/i.test(serviceInterest) || Boolean(recommendationRef),
    });

    let leadId: string | null = null;
    if (prisma) {
      try {
        const lead = await prisma.aILead.create({
          data: {
            name: cleanText(data.name, 120) || null,
            email: submittedEmail || null,
            phone: cleanText(data.phone, 40) || null,
            companyName: cleanText(data.companyName, 160) || null,
            industry: cleanText(data.industry, 120) || null,
            serviceInterest,
            budgetRange: cleanText(data.budgetRange, 80) || null,
            timeline: cleanText(data.timeline, 80) || null,
            projectSummary:
              cleanMultiline(data.projectSummary, 2000) ||
              "AI Growth Agent enquiry",
            leadScore: scoring.score,
            leadScoreEvidence: {
              points: scoring.points,
              signals: scoring.evidence,
            } as import("@prisma/client").Prisma.InputJsonValue,
            conversationId,
            campaignId: attribution.campaignId,
            campaignName: attribution.campaignName,
            entryPoint: attribution.entryPoint,
            triggerType: attribution.triggerType,
            sourceUrl: attribution.sourceUrl,
            referrer: safeUrl(clientEngagement.referrer),
            visitorLocale: requestLocale,
            engagementMode: attribution.engagementMode,
            visitorKey: attribution.visitorKey,
            contactConsent: data.contactConsent !== false,
            marketingConsent: data.marketingConsent === true,
          },
        });
        leadId = lead.id;
      } catch (err) {
        if (isAIStorageUnavailableError(err)) {
          logAIStorageIssue("lead_save_skipped", err);
        } else {
          console.error("[ai-agent] lead_save_failed", getErrorMessage(err));
          return NextResponse.json(
            { error: "Failed to save lead. Please try again." },
            { status: 500 },
          );
        }
      }
    }

    await recordLeadConversion(prisma, {
      campaignId: attribution.campaignId,
      leadId,
      conversationId,
      sessionId: ownedConversation?.sessionId ?? (sessionId || null),
      sourceUrl: attribution.sourceUrl,
      locale: requestLocale,
      visitorKey: attribution.visitorKey,
    });

    // Validate the chosen course/pack against the live catalog before the
    // client redirects, so a stale or manipulated slug can never send the
    // visitor to an invalid checkout.
    const checkoutRecommendation = await resolveAcademyRecommendationRef(
      prisma,
      requestLocale,
      recommendationRef,
    ).catch((err) => {
      console.error(
        "[ai-agent] lead_recommendation_resolve_failed",
        getErrorMessage(err),
      );
      return null;
    });

    // Notify admin only for leads the deterministic score ranks HOT/WARM.
    if (scoring.score === "HOT" || scoring.score === "WARM") {
      notifyAdminOfAILead({
        name: cleanText(data.name, 120) || undefined,
        email: submittedEmail || undefined,
        phone: cleanText(data.phone, 40) || undefined,
        companyName: cleanText(data.companyName, 160) || undefined,
        serviceInterest,
        leadScore: scoring.score,
        budgetRange: cleanText(data.budgetRange, 80) || undefined,
        timeline: cleanText(data.timeline, 80) || undefined,
        projectSummary: cleanMultiline(data.projectSummary, 2000),
      }).catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      leadId,
      leadScore: scoring.score,
      recommendation: checkoutRecommendation,
    });
  }

  if (action === "save_demo_request") {
    const data = body?.data as SaveDemoRequestPayload | undefined;
    if (!data?.demoType) {
      return NextResponse.json({ error: "Missing demo type" }, { status: 400 });
    }

    const demoSessionId = cleanText(body?.sessionId, 64);
    const demoConversation = await getOwnedConversation(
      prisma,
      cleanText(body?.conversationId, 64) || null,
      demoSessionId || null,
    );

    let demoId: string | null = null;
    if (prisma) {
      try {
        const demo = await prisma.aIDemoRequest.create({
          data: {
            demoType: cleanText(data.demoType, 120),
            name: cleanText(data.name, 120) || null,
            email: cleanText(data.email, 160) || null,
            phone: cleanText(data.phone, 40) || null,
            companyName: cleanText(data.companyName, 160) || null,
            preferredDate: data.preferredDate
              ? new Date(data.preferredDate)
              : null,
            preferredContactMethod: cleanText(data.preferredContactMethod, 40) || null,
            notes: cleanMultiline(data.notes, 2000) || null,
            conversationId: demoConversation?.id ?? null,
          },
        });
        demoId = demo.id;
      } catch (err) {
        if (isAIStorageUnavailableError(err)) {
          logAIStorageIssue("demo_request_save_skipped", err);
        } else {
          console.error(
            "[ai-agent] demo_request_save_failed",
            getErrorMessage(err),
          );
          return NextResponse.json(
            { error: "Failed to save demo request. Please try again." },
            { status: 500 },
          );
        }
      }
    }

    notifyAdminOfAIDemoRequest({
      name: data.name,
      email: data.email,
      demoType: data.demoType,
      notes: data.notes,
      companyName: data.companyName,
    }).catch(() => {});

    return NextResponse.json({ ok: true, demoId });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
