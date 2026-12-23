import type { EngagementCampaignInput } from "./validation";
import type {
  EngagementQuestionFlow,
  PublicEngagementCampaign,
} from "./types";

function pick(copy: { en: string; fr?: string } | undefined, locale: "en" | "fr") {
  if (!copy) return null;
  const value = locale === "fr" ? copy.fr || copy.en : copy.en;
  return value?.trim() || null;
}

/** Maps editor state to the public campaign shape for a faithful preview. */
export function campaignInputToPreview(
  input: Partial<EngagementCampaignInput>,
  locale: "en" | "fr",
): PublicEngagementCampaign {
  return {
    id: "preview",
    interactionType: input.interactionType ?? "WELCOME",
    triggerType: input.triggerType ?? "DELAY",
    headline: pick(input.headline, locale) ?? "Your headline appears here",
    description: pick(input.description, locale),
    ctaLabel: pick(input.ctaLabel, locale),
    ctaAction: input.ctaAction ?? "NONE",
    ctaHref: input.ctaHref || null,
    chatMode: input.chatMode || null,
    questionFlow:
      (input.questionFlow as unknown as EngagementQuestionFlow) ?? null,
    delaySeconds: input.delaySeconds ?? 5,
    scrollThreshold: input.scrollThreshold ?? 0,
    minPagesViewed: input.minPagesViewed ?? 0,
    timeOnPageSeconds: input.timeOnPageSeconds ?? 0,
    frequencyDays: input.frequencyDays ?? 7,
    priority: input.priority ?? 50,
    maxPerSession: input.maxPerSession ?? 1,
  };
}
