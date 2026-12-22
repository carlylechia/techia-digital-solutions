import { NextResponse } from "next/server";
import { deleteFromCloudinary, isCloudinaryConfigured, uploadToCloudinary } from "@/lib/cloudinary";
import { detectImageMime, isAllowedBlogImageMime } from "@/lib/blog/media-validation";
import { checkRateLimit, requestIp } from "@/lib/rate-limit";
import { getAdminSessionUser, writeAuditLog } from "@/lib/admin/session";
import { hasPermission } from "@/lib/admin/permissions";

const ALLOWED_KINDS = ["portrait", "cover", "portfolio", "gallery"] as const;
type UploadKind = (typeof ALLOWED_KINDS)[number];

const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "avif"];
const MAX_PORTRAIT_BYTES = 5 * 1024 * 1024;
const MAX_OTHER_BYTES = 8 * 1024 * 1024;
const MAX_DIMENSION = 8000;
const TEAM_MEDIA_PREFIX = "techia/team/";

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

function isUploadKind(value: unknown): value is UploadKind {
  return typeof value === "string" && (ALLOWED_KINDS as readonly string[]).includes(value);
}

export async function POST(request: Request) {
  let uploadedPublicId: string | null = null;
  try {
    if (!sameOrigin(request)) return noStoreJson({ ok: false, error: "Invalid request origin." }, 403);
    const actor = await getAdminSessionUser();
    if (!actor) return noStoreJson({ ok: false, error: "Sign in again to upload team media." }, 401);
    if (!hasPermission(actor.permissions, "team.manage")) {
      return noStoreJson({ ok: false, error: "You do not have permission to manage team media." }, 403);
    }

    const rate = checkRateLimit(`admin-team-upload:${actor.id}:${requestIp(request.headers)}`, 30, 60_000);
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
    const kindValue = formData.get("kind");
    if (!isUploadKind(kindValue)) {
      return noStoreJson({ ok: false, error: "Choose a valid image type." }, 400);
    }
    const kind: UploadKind = kindValue;

    const file = formData.get("file");
    if (!(file instanceof File)) return noStoreJson({ ok: false, error: "Choose an image file to upload." }, 400);

    const maxBytes = kind === "portrait" ? MAX_PORTRAIT_BYTES : MAX_OTHER_BYTES;
    const maxLabel = kind === "portrait" ? "5 MB" : "8 MB";
    if (file.size <= 0 || file.size > maxBytes) {
      return noStoreJson({ ok: false, error: `This image must be ${maxLabel} or smaller.` }, 400);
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

    const result = await uploadToCloudinary(file, `${TEAM_MEDIA_PREFIX}${kind}`, { forceSigned: true });
    uploadedPublicId = result.public_id;

    if (
      result.resource_type !== "image" ||
      !result.width ||
      !result.height ||
      result.width <= 0 ||
      result.height <= 0 ||
      result.width > MAX_DIMENSION ||
      result.height > MAX_DIMENSION ||
      (kind === "portrait" && (result.width < 200 || result.height < 200))
    ) {
      await deleteFromCloudinary(result.public_id).catch(() => undefined);
      uploadedPublicId = null;
      return noStoreJson(
        {
          ok: false,
          error:
            kind === "portrait"
              ? "Portrait images must be at least 200×200 px and no larger than 8000×8000 px."
              : "That image could not be verified. Use an image up to 8000×8000 px.",
        },
        415,
      );
    }

    if (!result.public_id.startsWith(TEAM_MEDIA_PREFIX)) {
      await deleteFromCloudinary(result.public_id).catch(() => undefined);
      uploadedPublicId = null;
      return noStoreJson({ ok: false, error: "The uploaded image could not be verified." }, 500);
    }

    uploadedPublicId = null;
    await writeAuditLog({
      actorId: actor.id,
      action: "team.image_uploaded",
      entityType: "TeamMedia",
      entityId: result.public_id,
      metadata: { kind, format: result.format, bytes: result.bytes, width: result.width, height: result.height },
      ip: requestIp(request.headers),
    }).catch(() => undefined);

    return noStoreJson({
      ok: true,
      image: {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
      },
    });
  } catch (error) {
    if (uploadedPublicId) await deleteFromCloudinary(uploadedPublicId).catch(() => undefined);
    console.error("[team-upload] upload failed", error instanceof Error ? error.message : error);
    return noStoreJson({ ok: false, error: "The image could not be uploaded right now. Please try again." }, 500);
  }
}

export async function DELETE(request: Request) {
  try {
    if (!sameOrigin(request)) return noStoreJson({ ok: false, error: "Invalid request origin." }, 403);
    const actor = await getAdminSessionUser();
    if (!actor) return noStoreJson({ ok: false, error: "Sign in again to remove team media." }, 401);
    if (!hasPermission(actor.permissions, "team.manage")) {
      return noStoreJson({ ok: false, error: "You do not have permission to manage team media." }, 403);
    }

    const rate = checkRateLimit(`admin-team-delete:${actor.id}:${requestIp(request.headers)}`, 40, 60_000);
    if (!rate.ok) {
      return NextResponse.json(
        { ok: false, error: "Too many requests. Wait a moment and try again." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfter), "Cache-Control": "no-store" } },
      );
    }

    let publicId = "";
    try {
      const body = (await request.json()) as { publicId?: unknown };
      if (typeof body?.publicId === "string") publicId = body.publicId.trim();
    } catch {
      publicId = "";
    }
    if (!publicId) publicId = new URL(request.url).searchParams.get("publicId")?.trim() || "";

    if (!publicId || publicId.length > 300 || !publicId.startsWith(TEAM_MEDIA_PREFIX)) {
      return noStoreJson({ ok: false, error: "This image cannot be removed from team media storage." }, 400);
    }

    if (isCloudinaryConfigured()) {
      await deleteFromCloudinary(publicId).catch(() => undefined);
    }

    await writeAuditLog({
      actorId: actor.id,
      action: "team.image_deleted",
      entityType: "TeamMedia",
      entityId: publicId,
      metadata: { publicId },
      ip: requestIp(request.headers),
    }).catch(() => undefined);

    return noStoreJson({ ok: true });
  } catch (error) {
    console.error("[team-upload] delete failed", error instanceof Error ? error.message : error);
    return noStoreJson({ ok: false, error: "The image could not be removed right now." }, 500);
  }
}
