"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getPrisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import { sanitizeText } from "@/lib/sanitize";
import { getAdminSessionUser, writeAuditLog } from "@/lib/admin/session";

export type ProfileActionState = {
  ok: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
} | null;

const localeSchema = z.enum(["en", "fr"]);

const profileSchema = z.object({
  locale: localeSchema,
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120, "Name is too long."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(180),
  jobTitle: z.string().trim().max(120, "Job title is too long.").optional().or(z.literal("")),
  phone: z
    .string()
    .trim()
    .max(40, "Phone number is too long.")
    .regex(/^[0-9+().\-\s]*$/, "Use digits, spaces and + ( ) - only.")
    .optional()
    .or(z.literal("")),
  bio: z.string().trim().max(600, "Bio must be 600 characters or fewer.").optional().or(z.literal("")),
});

const passwordSchema = z
  .object({
    locale: localeSchema,
    currentPassword: z.string().min(1, "Enter your current password.").max(200),
    newPassword: z.string().min(10, "New password must be at least 10 characters.").max(200),
    confirmPassword: z.string().min(1, "Confirm your new password.").max(200),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "The new passwords do not match.",
    path: ["confirmPassword"],
  });

function firstError(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }
  return {
    error: error.issues[0]?.message || Object.values(fieldErrors)[0] || "Check the highlighted fields.",
    fieldErrors,
  };
}

function cleanOptional(value: string | undefined) {
  const cleaned = sanitizeText(value || "");
  return cleaned ? cleaned : null;
}

function revalidateAdminWorkspace(locale: "en" | "fr") {
  revalidatePath(`/${locale}/admin`, "layout");
  revalidatePath(`/${locale}/admin/profile`);
}

export async function updateAdminProfileAction(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const actor = await getAdminSessionUser();
  if (!actor) return { ok: false, error: "Your session expired. Sign in again to continue." };

  const parsed = profileSchema.safeParse({
    locale: String(formData.get("locale") || "en"),
    name: String(formData.get("name") || ""),
    email: String(formData.get("email") || ""),
    jobTitle: String(formData.get("jobTitle") || ""),
    phone: String(formData.get("phone") || ""),
    bio: String(formData.get("bio") || ""),
  });
  if (!parsed.success) return { ok: false, ...firstError(parsed.error) };

  const prisma = getPrisma();
  if (!prisma) return { ok: false, error: "The database is temporarily unavailable. Try again shortly." };

  const data = parsed.data;

  try {
    const emailOwner = await prisma.adminUser.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (emailOwner && emailOwner.id !== actor.id) {
      return {
        ok: false,
        error: "That email is already used by another admin account.",
        fieldErrors: { email: "That email is already used by another admin account." },
      };
    }

    const updated = await prisma.adminUser.update({
      where: { id: actor.id },
      data: {
        name: sanitizeText(data.name),
        email: data.email,
        jobTitle: cleanOptional(data.jobTitle),
        phone: cleanOptional(data.phone),
        bio: cleanOptional(data.bio),
      },
      select: { name: true, email: true, jobTitle: true, phone: true, bio: true },
    });

    await writeAuditLog({
      actorId: actor.id,
      action: "admin.profile_updated",
      entityType: "AdminUser",
      entityId: actor.id,
      metadata: {
        emailChanged: updated.email !== actor.email,
        fields: ["name", "email", "jobTitle", "phone", "bio"],
      },
    });

    revalidateAdminWorkspace(data.locale);
    return {
      ok: true,
      message:
        updated.email !== actor.email
          ? "Profile saved. Use your new email address the next time you sign in."
          : "Profile saved successfully.",
    };
  } catch (error) {
    console.error("[admin-profile] update failed", error instanceof Error ? error.message : error);
    return { ok: false, error: "We could not save your profile right now. Please try again." };
  }
}

export async function changeAdminPasswordAction(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const actor = await getAdminSessionUser();
  if (!actor) return { ok: false, error: "Your session expired. Sign in again to continue." };

  const parsed = passwordSchema.safeParse({
    locale: String(formData.get("locale") || "en"),
    currentPassword: String(formData.get("currentPassword") || ""),
    newPassword: String(formData.get("newPassword") || ""),
    confirmPassword: String(formData.get("confirmPassword") || ""),
  });
  if (!parsed.success) return { ok: false, ...firstError(parsed.error) };

  const prisma = getPrisma();
  if (!prisma) return { ok: false, error: "The database is temporarily unavailable. Try again shortly." };

  const data = parsed.data;

  try {
    const user = await prisma.adminUser.findUnique({
      where: { id: actor.id },
      select: { id: true, passwordHash: true },
    });
    if (!user) return { ok: false, error: "Your account could not be found." };

    const currentMatches = user.passwordHash
      ? await verifyPassword(data.currentPassword, user.passwordHash)
      : Boolean(process.env.ADMIN_PASSWORD_SEED) && data.currentPassword === process.env.ADMIN_PASSWORD_SEED;

    if (!currentMatches) {
      return {
        ok: false,
        error: "Your current password is incorrect.",
        fieldErrors: { currentPassword: "Current password is incorrect." },
      };
    }

    if (await verifyPassword(data.newPassword, user.passwordHash)) {
      return {
        ok: false,
        error: "Choose a new password that is different from your current one.",
        fieldErrors: { newPassword: "Choose a password you have not just been using." },
      };
    }

    await prisma.adminUser.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(data.newPassword),
        passwordChangedAt: new Date(),
      },
    });

    await writeAuditLog({
      actorId: actor.id,
      action: "admin.password_changed",
      entityType: "AdminUser",
      entityId: actor.id,
      metadata: { selfService: true },
    });

    revalidateAdminWorkspace(data.locale);
    return { ok: true, message: "Password updated. Use your new password the next time you sign in." };
  } catch (error) {
    console.error("[admin-profile] password change failed", error instanceof Error ? error.message : error);
    return { ok: false, error: "We could not update your password right now. Please try again." };
  }
}
