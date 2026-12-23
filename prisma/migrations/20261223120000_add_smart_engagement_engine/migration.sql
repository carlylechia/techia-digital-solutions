-- Additive smart website engagement engine. No existing table, row or column is
-- dropped or rewritten. AI conversation, lead and usage history is preserved.

-- ─── Additive AI attribution columns ─────────────────────────────────────────
ALTER TABLE "AIConversation"
  ADD COLUMN "engagementMode" TEXT,
  ADD COLUMN "entrySource" TEXT,
  ADD COLUMN "campaignId" TEXT,
  ADD COLUMN "campaignName" TEXT,
  ADD COLUMN "triggerType" TEXT,
  ADD COLUMN "visitorKey" TEXT,
  ADD COLUMN "serviceSlug" TEXT,
  ADD COLUMN "pagePath" TEXT,
  ADD COLUMN "pageTitle" TEXT;

ALTER TABLE "AILead"
  ADD COLUMN "leadScoreEvidence" JSONB,
  ADD COLUMN "campaignId" TEXT,
  ADD COLUMN "campaignName" TEXT,
  ADD COLUMN "entryPoint" TEXT,
  ADD COLUMN "triggerType" TEXT,
  ADD COLUMN "sourceUrl" TEXT,
  ADD COLUMN "referrer" TEXT,
  ADD COLUMN "visitorLocale" TEXT,
  ADD COLUMN "engagementMode" TEXT,
  ADD COLUMN "visitorKey" TEXT,
  ADD COLUMN "contactConsent" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "marketingConsent" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "AIUsage"
  ADD COLUMN "engagementMode" TEXT,
  ADD COLUMN "campaignId" TEXT;

CREATE INDEX "AIConversation_engagementMode_idx" ON "AIConversation"("engagementMode");
CREATE INDEX "AIConversation_campaignId_idx" ON "AIConversation"("campaignId");
CREATE INDEX "AIConversation_visitorKey_idx" ON "AIConversation"("visitorKey");
CREATE INDEX "AILead_campaignId_idx" ON "AILead"("campaignId");
CREATE INDEX "AILead_conversationId_idx" ON "AILead"("conversationId");
CREATE INDEX "AILead_visitorLocale_idx" ON "AILead"("visitorLocale");
CREATE INDEX "AIUsage_engagementMode_idx" ON "AIUsage"("engagementMode");
CREATE INDEX "AIUsage_campaignId_idx" ON "AIUsage"("campaignId");

-- ─── Engagement settings singleton ───────────────────────────────────────────
CREATE TABLE "EngagementSetting" (
  "id" TEXT NOT NULL,
  "growthAgentEnabled" BOOLEAN NOT NULL DEFAULT true,
  "welcomeEnabled" BOOLEAN NOT NULL DEFAULT true,
  "exitIntentEnabled" BOOLEAN NOT NULL DEFAULT true,
  "contextualPromptsEnabled" BOOLEAN NOT NULL DEFAULT true,
  "activeDirectivesEnabled" BOOLEAN NOT NULL DEFAULT true,
  "updatedById" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "EngagementSetting_pkey" PRIMARY KEY ("id")
);

-- ─── Campaigns ───────────────────────────────────────────────────────────────
CREATE TABLE "EngagementCampaign" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "interactionType" TEXT NOT NULL DEFAULT 'WELCOME',
  "headlineEn" TEXT NOT NULL,
  "headlineFr" TEXT,
  "descriptionEn" TEXT,
  "descriptionFr" TEXT,
  "triggerType" TEXT NOT NULL DEFAULT 'DELAY',
  "triggerConfig" JSONB,
  "pageIncludePatterns" JSONB,
  "pageExcludePatterns" JSONB,
  "deviceTargeting" JSONB,
  "localeTargeting" JSONB,
  "visitorTargeting" TEXT NOT NULL DEFAULT 'ALL',
  "delaySeconds" INTEGER NOT NULL DEFAULT 5,
  "scrollThreshold" INTEGER NOT NULL DEFAULT 0,
  "minPagesViewed" INTEGER NOT NULL DEFAULT 0,
  "timeOnPageSeconds" INTEGER NOT NULL DEFAULT 0,
  "frequencyDays" INTEGER NOT NULL DEFAULT 7,
  "maxPerSession" INTEGER NOT NULL DEFAULT 1,
  "startAt" TIMESTAMP(3),
  "endAt" TIMESTAMP(3),
  "priority" INTEGER NOT NULL DEFAULT 50,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "ctaLabelEn" TEXT,
  "ctaLabelFr" TEXT,
  "ctaAction" TEXT NOT NULL DEFAULT 'NONE',
  "ctaHref" TEXT,
  "chatMode" TEXT,
  "questionFlow" JSONB,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "EngagementCampaign_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EngagementCampaign_status_priority_idx" ON "EngagementCampaign"("status", "priority");
CREATE INDEX "EngagementCampaign_interactionType_status_idx" ON "EngagementCampaign"("interactionType", "status");
CREATE INDEX "EngagementCampaign_startAt_endAt_idx" ON "EngagementCampaign"("startAt", "endAt");

-- ─── Events ──────────────────────────────────────────────────────────────────
CREATE TABLE "EngagementEvent" (
  "id" TEXT NOT NULL,
  "campaignId" TEXT,
  "eventType" TEXT NOT NULL,
  "sessionId" TEXT NOT NULL,
  "visitorKey" TEXT,
  "pagePath" TEXT,
  "locale" TEXT,
  "device" TEXT,
  "metadata" JSONB,
  "dedupeKey" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "EngagementEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EngagementEvent_dedupeKey_key" ON "EngagementEvent"("dedupeKey");
CREATE INDEX "EngagementEvent_campaignId_eventType_createdAt_idx" ON "EngagementEvent"("campaignId", "eventType", "createdAt");
CREATE INDEX "EngagementEvent_visitorKey_eventType_createdAt_idx" ON "EngagementEvent"("visitorKey", "eventType", "createdAt");
CREATE INDEX "EngagementEvent_sessionId_idx" ON "EngagementEvent"("sessionId");
CREATE INDEX "EngagementEvent_eventType_createdAt_idx" ON "EngagementEvent"("eventType", "createdAt");
CREATE INDEX "EngagementEvent_createdAt_idx" ON "EngagementEvent"("createdAt");

ALTER TABLE "EngagementEvent"
  ADD CONSTRAINT "EngagementEvent_campaignId_fkey"
  FOREIGN KEY ("campaignId") REFERENCES "EngagementCampaign"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- ─── Anonymous visitor summary ───────────────────────────────────────────────
CREATE TABLE "VisitorEngagement" (
  "id" TEXT NOT NULL,
  "visitorKey" TEXT NOT NULL,
  "sessionId" TEXT,
  "locale" TEXT,
  "device" TEXT,
  "firstPath" TEXT,
  "lastPath" TEXT,
  "visitCount" INTEGER NOT NULL DEFAULT 1,
  "impressions" INTEGER NOT NULL DEFAULT 0,
  "dismissals" INTEGER NOT NULL DEFAULT 0,
  "conversationsStarted" INTEGER NOT NULL DEFAULT 0,
  "formsSubmitted" INTEGER NOT NULL DEFAULT 0,
  "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastEngagedAt" TIMESTAMP(3),

  CONSTRAINT "VisitorEngagement_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "VisitorEngagement_visitorKey_key" ON "VisitorEngagement"("visitorKey");
CREATE INDEX "VisitorEngagement_lastSeenAt_idx" ON "VisitorEngagement"("lastSeenAt");
CREATE INDEX "VisitorEngagement_sessionId_idx" ON "VisitorEngagement"("sessionId");

-- ─── Structured answers ──────────────────────────────────────────────────────
CREATE TABLE "EngagementResponse" (
  "id" TEXT NOT NULL,
  "campaignId" TEXT NOT NULL,
  "sessionId" TEXT NOT NULL,
  "visitorKey" TEXT,
  "conversationId" TEXT,
  "pagePath" TEXT,
  "locale" TEXT,
  "answers" JSONB NOT NULL,
  "completed" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "EngagementResponse_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EngagementResponse_campaignId_createdAt_idx" ON "EngagementResponse"("campaignId", "createdAt");
CREATE INDEX "EngagementResponse_visitorKey_idx" ON "EngagementResponse"("visitorKey");
CREATE INDEX "EngagementResponse_conversationId_idx" ON "EngagementResponse"("conversationId");
CREATE INDEX "EngagementResponse_sessionId_idx" ON "EngagementResponse"("sessionId");

ALTER TABLE "EngagementResponse"
  ADD CONSTRAINT "EngagementResponse_campaignId_fkey"
  FOREIGN KEY ("campaignId") REFERENCES "EngagementCampaign"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- ─── Campaign conversions ────────────────────────────────────────────────────
CREATE TABLE "CampaignConversion" (
  "id" TEXT NOT NULL,
  "campaignId" TEXT NOT NULL,
  "leadId" TEXT,
  "conversationId" TEXT,
  "conversionType" TEXT NOT NULL,
  "sourceUrl" TEXT,
  "locale" TEXT,
  "verified" BOOLEAN NOT NULL DEFAULT true,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "CampaignConversion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CampaignConversion_campaignId_leadId_conversionType_key" ON "CampaignConversion"("campaignId", "leadId", "conversionType");
CREATE INDEX "CampaignConversion_campaignId_createdAt_idx" ON "CampaignConversion"("campaignId", "createdAt");
CREATE INDEX "CampaignConversion_conversionType_createdAt_idx" ON "CampaignConversion"("conversionType", "createdAt");
CREATE INDEX "CampaignConversion_leadId_idx" ON "CampaignConversion"("leadId");

ALTER TABLE "CampaignConversion"
  ADD CONSTRAINT "CampaignConversion_campaignId_fkey"
  FOREIGN KEY ("campaignId") REFERENCES "EngagementCampaign"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- ─── Backfill new engagement permissions on existing roles ───────────────────
-- Existing roles keep working without manual intervention, while every
-- permission remains independently editable afterwards.
UPDATE "AdminRole"
SET "permissions" = ARRAY(
  SELECT DISTINCT permission
  FROM unnest(
    "permissions"
    || ARRAY['engagement.view', 'engagement.analytics.view']::TEXT[]
    || CASE
      WHEN "level" >= 45 AND 'ai.leads.view' = ANY("permissions")
        THEN ARRAY['engagement.manage']::TEXT[]
      WHEN "name" IN ('super_admin', 'admin')
        THEN ARRAY['engagement.manage']::TEXT[]
      ELSE ARRAY[]::TEXT[]
    END
  ) AS permission
);
