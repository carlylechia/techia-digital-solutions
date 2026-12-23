"use server";

import { revalidatePath } from "next/cache";
import { z, ZodError } from "zod";
import { requireAdmin, writeAuditLog } from "@/lib/admin/session";
import { getPrisma } from "@/lib/prisma";
import {
  createEngagementCampaign,
  duplicateEngagementCampaign,
  saveEngagementSettings,
  setEngagementCampaignStatus,
  updateEngagementCampaign,
} from "@/lib/engagement/service";
import { engagementCampaignInputSchema } from "@/lib/engagement/validation";

export type EngagementActionState = {
  success: boolean;
  error?: string;
  campaignId?: string;
} | null;

function actionError(error: unknown): string {
  if (error instanceof ZodError) {
    return error.issues[0]?.message || "Invalid campaign configuration.";
  }
  if (error instanceof Error) {
    if (error.message === "Unauthorized") return "Please sign in again.";
    if (error.message === "Forbidden") return "You do not have permission for this action.";
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

function readLocale(formData: FormData): "en" | "fr" {
  return formData.get("locale") === "fr" ? "fr" : "en";
}

// ─── Feature flags ───────────────────────────────────────────────────────────

export async function updateEngagementSettingsAction(
  _prevState: EngagementActionState,
  formData: FormData,
): Promise<EngagementActionState> {
  try {
    const actor = await requireAdmin("engagement.manage");
    const prisma = getPrisma();
    if (!prisma) return { success: false, error: "Database unavailable." };
    const locale = readLocale(formData);

    await saveEngagementSettings(
      prisma,
      {
        growthAgentEnabled: formData.get("growthAgentEnabled") === "on",
        welcomeEnabled: formData.get("welcomeEnabled") === "on",
        exitIntentEnabled: formData.get("exitIntentEnabled") === "on",
        contextualPromptsEnabled:
          formData.get("contextualPromptsEnabled") === "on",
        activeDirectivesEnabled:
          formData.get("activeDirectivesEnabled") === "on",
      },
      actor.id,
    );

    await writeAuditLog({
      actorId: actor.id,
      action: "engagement.settings.updated",
      entityType: "EngagementSetting",
      entityId: "default",
      metadata: {
        growthAgentEnabled: formData.get("growthAgentEnabled") === "on",
        welcomeEnabled: formData.get("welcomeEnabled") === "on",
        exitIntentEnabled: formData.get("exitIntentEnabled") === "on",
        contextualPromptsEnabled:
          formData.get("contextualPromptsEnabled") === "on",
        activeDirectivesEnabled:
          formData.get("activeDirectivesEnabled") === "on",
      },
    });

    revalidatePath(`/${locale}/admin/engagement`);
    return { success: true };
  } catch (error) {
    return { success: false, error: actionError(error) };
  }
}

// ─── Campaigns ──────────────────────────────────────────────────────────────

export async function saveEngagementCampaignAction(
  _prevState: EngagementActionState,
  formData: FormData,
): Promise<EngagementActionState> {
  try {
    const actor = await requireAdmin("engagement.manage");
    const prisma = getPrisma();
    if (!prisma) return { success: false, error: "Database unavailable." };
    const locale = readLocale(formData);
    const id = String(formData.get("id") || "").trim();
    const rawPayload = String(formData.get("payload") || "");
    if (!rawPayload || rawPayload.length > 120_000) {
      return { success: false, error: "The campaign payload is missing or too large." };
    }

    const input = engagementCampaignInputSchema.parse(JSON.parse(rawPayload));
    const campaign = id
      ? await updateEngagementCampaign(prisma, id, input)
      : await createEngagementCampaign(prisma, input, actor.id);

    await writeAuditLog({
      actorId: actor.id,
      action: id ? "engagement.campaign.updated" : "engagement.campaign.created",
      entityType: "EngagementCampaign",
      entityId: campaign.id,
      metadata: {
        interactionType: campaign.interactionType,
        status: campaign.status,
      },
    });

    revalidatePath(`/${locale}/admin/engagement`);
    revalidatePath(`/${locale}/admin/engagement/${campaign.id}`);
    return { success: true, campaignId: campaign.id };
  } catch (error) {
    return { success: false, error: actionError(error) };
  }
}

const campaignStatusSchema = z.object({
  locale: z.enum(["en", "fr"]),
  id: z.string().min(1),
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"]),
});

export async function setEngagementCampaignStatusAction(
  _prevState: EngagementActionState,
  formData: FormData,
): Promise<EngagementActionState> {
  try {
    const actor = await requireAdmin("engagement.manage");
    const prisma = getPrisma();
    if (!prisma) return { success: false, error: "Database unavailable." };
    const parsed = campaignStatusSchema.parse({
      locale: formData.get("locale"),
      id: formData.get("id"),
      status: formData.get("status"),
    });

    await setEngagementCampaignStatus(prisma, parsed.id, parsed.status);
    await writeAuditLog({
      actorId: actor.id,
      action: `engagement.campaign.${parsed.status.toLowerCase()}`,
      entityType: "EngagementCampaign",
      entityId: parsed.id,
      metadata: { status: parsed.status },
    });

    revalidatePath(`/${parsed.locale}/admin/engagement`);
    revalidatePath(`/${parsed.locale}/admin/engagement/${parsed.id}`);
    return { success: true, campaignId: parsed.id };
  } catch (error) {
    return { success: false, error: actionError(error) };
  }
}

const duplicateSchema = z.object({
  locale: z.enum(["en", "fr"]),
  id: z.string().min(1),
});

export async function duplicateEngagementCampaignAction(
  _prevState: EngagementActionState,
  formData: FormData,
): Promise<EngagementActionState> {
  try {
    const actor = await requireAdmin("engagement.manage");
    const prisma = getPrisma();
    if (!prisma) return { success: false, error: "Database unavailable." };
    const parsed = duplicateSchema.parse({
      locale: formData.get("locale"),
      id: formData.get("id"),
    });

    const copy = await duplicateEngagementCampaign(prisma, parsed.id, actor.id);
    if (!copy) return { success: false, error: "Campaign not found." };

    await writeAuditLog({
      actorId: actor.id,
      action: "engagement.campaign.duplicated",
      entityType: "EngagementCampaign",
      entityId: copy.id,
      metadata: { sourceId: parsed.id },
    });

    revalidatePath(`/${parsed.locale}/admin/engagement`);
    return { success: true, campaignId: copy.id };
  } catch (error) {
    return { success: false, error: actionError(error) };
  }
}
