import { NextResponse } from "next/server";
import { deleteFromCloudinary, isCloudinaryConfigured, uploadToCloudinary } from "@/lib/cloudinary";
import { detectImageMime, isAllowedBlogImageMime } from "@/lib/blog/media-validation";
import { checkRateLimit, requestIp } from "@/lib/rate-limit";
import { getAdminSessionUser, writeAuditLog } from "@/lib/admin/session";
import { getPrisma } from "@/lib/prisma";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "avif"];

function noStoreJson(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  let uploadedPublicId: string | null = null;
  try {
    if (!sameOrigin(request)) return noStoreJson({ ok: false, error: "Invalid request origin." }, 403);
    const actor = await getAdminSessionUser();
    if (!actor) return noStoreJson({ ok: false, error: "Sign in again to update your photo." }, 401);

    const rate = checkRateLimit(`admin-avatar:${actor.id}:${requestIp(request.headers)}`, 12, 60_000);
    if (!rate.ok) {
      return NextResponse.json(
        { ok: false, error: "Too many uploads. Wait a moment and try again." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfter), "Cache-Control": "no-store" } },
      );
    }

    if (!isCloudinaryConfigured()) {
      return noStoreJson({ ok: false, error: "Image storage is not configured yet." }, 503);
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return noStoreJson({ ok: false, error: "Choose an image file to upload." }, 400);
    if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
      return noStoreJson({ ok: false, error: "Profile photos must be 5 MB or smaller." }, 400);
    }

    const detected = detectImageMime(await file.arrayBuffer());
    if (!isAllowedBlogImageMime(detected)) {
      return noStoreJson({ ok: false, error: "Upload a JPEG, PNG, WebP or AVIF image." }, 415);
    }
    if (file.type && file.type.toLowerCase() !== detected) {
      return noStoreJson({ ok: false, error: "The file content does not match its image type." }, 415);
    }
    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return noStoreJson({ ok: false, error: "The image extension is not allowed." }, 415);
    }

    const result = await uploadToCloudinary(file, "techia/admin/avatars", { forceSigned: true });
    uploadedPublicId = result.public_id;
    if (result.resource_type !== "image" || !result.width || !result.height || result.width > 6000 || result.height > 6000) {
      await deleteFromCloudinary(result.public_id).catch(() => undefined);
      return noStoreJson({ ok: false, error: "That image could not be verified. Try a different photo." }, 415);
    }

    const prisma = getPrisma();
    if (!prisma) {
      await deleteFromCloudinary(result.public_id).catch(() => undefined);
      return noStoreJson({ ok: false, error: "The database is temporarily unavailable." }, 503);
    }

    const previous = await prisma.adminUser.findUnique({
      where: { id: actor.id },
      select: { avatarPublicId: true },
    });

    await prisma.adminUser.update({
      where: { id: actor.id },
      data: { avatarUrl: result.secure_url, avatarPublicId: result.public_id },
    });
    uploadedPublicId = null;

    if (previous?.avatarPublicId && previous.avatarPublicId !== result.public_id) {
      await deleteFromCloudinary(previous.avatarPublicId).catch(() => undefined);
    }

    await writeAuditLog({
      actorId: actor.id,
      action: "admin.avatar_updated",
      entityType: "AdminUser",
      entityId: actor.id,
      metadata: { format: result.format, bytes: result.bytes },
    });

    return noStoreJson({ ok: true, avatarUrl: result.secure_url });
  } catch (error) {
    if (uploadedPublicId) await deleteFromCloudinary(uploadedPublicId).catch(() => undefined);
    console.error("[admin-avatar] upload failed", error instanceof Error ? error.message : error);
    return noStoreJson({ ok: false, error: "The photo could not be uploaded right now. Please try again." }, 500);
  }
}

export async function DELETE(request: Request) {
  try {
    if (!sameOrigin(request)) return noStoreJson({ ok: false, error: "Invalid request origin." }, 403);
    const actor = await getAdminSessionUser();
    if (!actor) return noStoreJson({ ok: false, error: "Sign in again to remove your photo." }, 401);

    const prisma = getPrisma();
    if (!prisma) return noStoreJson({ ok: false, error: "The database is temporarily unavailable." }, 503);

    const user = await prisma.adminUser.findUnique({
      where: { id: actor.id },
      select: { avatarPublicId: true },
    });
    await prisma.adminUser.update({
      where: { id: actor.id },
      data: { avatarUrl: null, avatarPublicId: null },
    });
    if (user?.avatarPublicId) await deleteFromCloudinary(user.avatarPublicId).catch(() => undefined);

    await writeAuditLog({
      actorId: actor.id,
      action: "admin.avatar_removed",
      entityType: "AdminUser",
      entityId: actor.id,
    });

    return noStoreJson({ ok: true });
  } catch (error) {
    console.error("[admin-avatar] remove failed", error instanceof Error ? error.message : error);
    return noStoreJson({ ok: false, error: "The photo could not be removed right now." }, 500);
  }
}
