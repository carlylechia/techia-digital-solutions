import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { checkRateLimit, requestIp } from "@/lib/rate-limit";
import { detectDevice } from "@/lib/engagement/rules";
import { getPublicEngagementConfig } from "@/lib/engagement/service";
import { DEFAULT_ENGAGEMENT_SETTINGS } from "@/lib/engagement/types";
import { engagementCampaignQuerySchema } from "@/lib/engagement/validation";

export const dynamic = "force-dynamic";

/**
 * Public engagement configuration. Returns only the campaigns eligible for
 * this path/locale/device/visitor and the independent feature flags. It never
 * calls the AI provider.
 */
export async function GET(request: NextRequest) {
  const limit = checkRateLimit(
    `engagement-config:${requestIp(request.headers)}`,
    120,
    60_000,
  );
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const url = new URL(request.url);
  const parsed = engagementCampaignQuerySchema.safeParse(
    Object.fromEntries(url.searchParams.entries()),
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query" }, { status: 400 });
  }

  const prisma = getPrisma();
  if (!prisma) {
    return NextResponse.json({
      settings: DEFAULT_ENGAGEMENT_SETTINGS,
      campaigns: [],
      visitor: {
        visitorKey: parsed.data.visitorKey ?? null,
        sessionId: parsed.data.sessionId ?? null,
        isReturning: false,
        device: parsed.data.device ?? "desktop",
        locale: parsed.data.locale,
      },
    });
  }

  const device =
    parsed.data.device ??
    detectDevice({
      width: 0,
      userAgent: request.headers.get("user-agent") ?? "",
    });

  const config = await getPublicEngagementConfig(prisma, {
    path: parsed.data.path,
    locale: parsed.data.locale,
    device,
    visitorKey: parsed.data.visitorKey ?? null,
    sessionId: parsed.data.sessionId ?? null,
    isReturning:
      parsed.data.isReturning === "1" || parsed.data.isReturning === "true",
  });

  return NextResponse.json(config, {
    headers: { "Cache-Control": "private, max-age=30" },
  });
}
