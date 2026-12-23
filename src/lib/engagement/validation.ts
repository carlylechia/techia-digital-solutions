import { z } from "zod";
import { AI_ENGAGEMENT_MODES } from "@/lib/ai/modes";
import {
  ENGAGEMENT_ANSWER_TYPES,
  ENGAGEMENT_CAMPAIGN_STATUSES,
  ENGAGEMENT_CTA_ACTIONS,
  ENGAGEMENT_DEVICE_TARGETS,
  ENGAGEMENT_EVENT_TYPES,
  ENGAGEMENT_INTERACTION_TYPES,
  ENGAGEMENT_TRIGGER_TYPES,
  ENGAGEMENT_VISITOR_TARGETING,
} from "./types";
import { isSafeNavigationHref } from "./rules";

/**
 * Zod schemas for every engagement boundary: admin campaign writes, public
 * event batches and structured question-flow answers. Server actions and API
 * routes parse untrusted input through these before touching the database.
 */

const localizedCopySchema = z.object({
  en: z.string().trim().min(1).max(400),
  fr: z.string().trim().max(400).optional(),
});

const pathPatternSchema = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .refine(
    (value) =>
      value.startsWith("/") || value.startsWith("http://") || value.startsWith("https://"),
    "Patterns must start with / or be an absolute URL",
  );

const optionalDateString = z.preprocess(
  (value) => (value === "" || value === undefined ? null : value),
  z
    .union([z.string().datetime({ offset: true }), z.string().datetime(), z.null()])
    .optional(),
);

const navigationHrefSchema = z
  .string()
  .trim()
  .max(300)
  .refine(
    (value) => value === "" || isSafeNavigationHref(value),
    "Use a relative path or an http(s) URL",
  );

const questionOptionSchema = z.object({
  id: z.string().trim().min(1).max(60),
  label: localizedCopySchema,
});

const questionStepSchema = z.object({
  id: z.string().trim().min(1).max(60),
  question: localizedCopySchema,
  description: localizedCopySchema.optional(),
  answerType: z.enum(ENGAGEMENT_ANSWER_TYPES),
  options: z.array(questionOptionSchema).max(10).optional(),
  required: z.boolean().optional().default(false),
  allowFreeText: z.boolean().optional().default(false),
  nextStepId: z.string().trim().max(60).nullable().optional(),
  cta: z
    .object({
      label: localizedCopySchema,
      action: z.enum(ENGAGEMENT_CTA_ACTIONS),
      href: navigationHrefSchema.optional(),
    })
    .nullable()
    .optional(),
});

export const engagementQuestionFlowSchema = z
  .object({
    version: z.literal(1),
    startStepId: z.string().trim().max(60).optional(),
    steps: z.array(questionStepSchema).min(1).max(8),
  })
  .superRefine((flow, ctx) => {
    const ids = new Set<string>();
    for (const step of flow.steps) {
      if (ids.has(step.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate step id: ${step.id}`,
          path: ["steps"],
        });
      }
      ids.add(step.id);
      if (
        (step.answerType === "SINGLE_CHOICE" ||
          step.answerType === "MULTI_CHOICE") &&
        (!step.options || step.options.length < 2)
      ) {
        ctx.addIssue({
          code: "custom",
          message: `Step ${step.id} needs at least two options`,
          path: ["steps"],
        });
      }
    }
    for (const step of flow.steps) {
      if (step.nextStepId && !ids.has(step.nextStepId)) {
        ctx.addIssue({
          code: "custom",
          message: `Step ${step.id} points to an unknown next step`,
          path: ["steps"],
        });
      }
      if (step.cta?.action === "NAVIGATE" && !step.cta.href) {
        ctx.addIssue({
          code: "custom",
          message: `Step ${step.id} navigates but has no destination`,
          path: ["steps"],
        });
      }
    }
    if (flow.startStepId && !ids.has(flow.startStepId)) {
      ctx.addIssue({
        code: "custom",
        message: "startStepId does not match any step",
        path: ["startStepId"],
      });
    }
  });

export const engagementCampaignInputSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    interactionType: z.enum(ENGAGEMENT_INTERACTION_TYPES),
    headline: localizedCopySchema,
    description: localizedCopySchema.optional(),
    triggerType: z.enum(ENGAGEMENT_TRIGGER_TYPES),
    triggerConfig: z
      .object({
        scrollPercent: z.coerce.number().int().min(0).max(100).optional(),
        pagesViewed: z.coerce.number().int().min(0).max(100).optional(),
        timeOnPageSeconds: z.coerce.number().int().min(0).max(3600).optional(),
      })
      .optional(),
    pageIncludePatterns: z.array(pathPatternSchema).max(50).default([]),
    pageExcludePatterns: z.array(pathPatternSchema).max(50).default([]),
    deviceTargeting: z.array(z.enum(ENGAGEMENT_DEVICE_TARGETS)).max(3).default([]),
    localeTargeting: z.array(z.enum(["en", "fr"])).max(2).default([]),
    visitorTargeting: z.enum(ENGAGEMENT_VISITOR_TARGETING).default("ALL"),
    delaySeconds: z.coerce.number().int().min(0).max(600).default(5),
    scrollThreshold: z.coerce.number().int().min(0).max(100).default(0),
    minPagesViewed: z.coerce.number().int().min(0).max(100).default(0),
    timeOnPageSeconds: z.coerce.number().int().min(0).max(3600).default(0),
    frequencyDays: z.coerce.number().int().min(0).max(365).default(7),
    maxPerSession: z.coerce.number().int().min(0).max(20).default(1),
    startAt: optionalDateString,
    endAt: optionalDateString,
    priority: z.coerce.number().int().min(0).max(1000).default(50),
    status: z.enum(ENGAGEMENT_CAMPAIGN_STATUSES).default("DRAFT"),
    ctaLabel: localizedCopySchema.optional(),
    ctaAction: z.enum(ENGAGEMENT_CTA_ACTIONS).default("NONE"),
    ctaHref: navigationHrefSchema.optional(),
    chatMode: z.enum(AI_ENGAGEMENT_MODES).optional().or(z.literal("")),
    questionFlow: engagementQuestionFlowSchema.nullable().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.startAt && value.endAt) {
      if (new Date(value.endAt).getTime() <= new Date(value.startAt).getTime()) {
        ctx.addIssue({
          code: "custom",
          message: "End date must be after the start date",
          path: ["endAt"],
        });
      }
    }
    if (value.ctaAction === "NAVIGATE" && !value.ctaHref) {
      ctx.addIssue({
        code: "custom",
        message: "A destination is required when the CTA navigates",
        path: ["ctaHref"],
      });
    }
    if (value.ctaAction === "START_QUESTION_FLOW" && !value.questionFlow) {
      ctx.addIssue({
        code: "custom",
        message: "Configure a question flow before using this CTA",
        path: ["questionFlow"],
      });
    }
  });

export type EngagementCampaignInput = z.infer<
  typeof engagementCampaignInputSchema
>;

export const engagementEventBatchSchema = z.object({
  sessionId: z.string().trim().min(1).max(64),
  visitorKey: z.string().trim().max(64).optional(),
  locale: z.enum(["en", "fr"]).optional(),
  device: z.enum(ENGAGEMENT_DEVICE_TARGETS).optional(),
  pagePath: z.string().trim().max(256).optional(),
  events: z
    .array(
      z.object({
        campaignId: z.string().trim().max(64).optional(),
        eventType: z.enum(ENGAGEMENT_EVENT_TYPES),
        metadata: z
          .record(
            z.string().max(40),
            z.union([z.string().max(500), z.number(), z.boolean()]),
          )
          .optional(),
        dedupeKey: z.string().trim().max(160).optional(),
      }),
    )
    .min(1)
    .max(20),
});

export type EngagementEventBatch = z.infer<
  typeof engagementEventBatchSchema
>;

export const engagementResponseSchema = z.object({
  campaignId: z.string().trim().min(1).max(64),
  sessionId: z.string().trim().min(1).max(64),
  visitorKey: z.string().trim().max(64).optional(),
  conversationId: z.string().trim().max(64).optional(),
  pagePath: z.string().trim().max(256).optional(),
  locale: z.enum(["en", "fr"]).optional(),
  completed: z.boolean().optional().default(true),
  answers: z
    .array(
      z.object({
        stepId: z.string().trim().min(1).max(60),
        question: z.string().trim().max(300).optional(),
        answer: z.union([
          z.string().trim().max(1000),
          z.array(z.string().trim().max(300)).max(20),
        ]),
      }),
    )
    .min(1)
    .max(20),
});

export type EngagementResponseInput = z.infer<
  typeof engagementResponseSchema
>;

export const engagementCampaignQuerySchema = z.object({
  path: z.string().trim().max(256).default("/"),
  locale: z.enum(["en", "fr"]).default("en"),
  device: z.enum(ENGAGEMENT_DEVICE_TARGETS).optional(),
  visitorKey: z.string().trim().max(64).optional(),
  sessionId: z.string().trim().max(64).optional(),
  isReturning: z
    .union([z.literal("1"), z.literal("true"), z.literal("0"), z.literal("false")])
    .optional(),
  pagesViewed: z.coerce.number().int().min(0).max(1000).optional(),
});
