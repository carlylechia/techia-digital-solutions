import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { hashIp } from "@/lib/ai/ip-hash";
import { checkRateLimit, requestIp } from "@/lib/rate-limit";
import { recordEngagementEvents } from "@/lib/engagement/service";
import { engagementEventBatchSchema } from "@/lib/engagement/validation";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16_000;

/**
 * Batched, anonymous engagement events (impressions, dismissals, CTA clicks,
 * chat opens). Validated, rate-limited and deduplicated by the client-provided
 * dedupe key so retries never double count.
 */
export async function POST(request: NextRequest) {
  const ipHash = hashIp(requestIp(request.headers));
  const limit = checkRateLimit(`engagement-events:${ipHash}`, 60, 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = engagementEventBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid event payload" }, { status: 400 });
  }
  // Conversion events are written by trusted server flows (the AI lead route),
  // never by an anonymous browser, so they cannot be forged here.
  const serverOnlyTypes = new Set(["LEAD_SUBMITTED", "CONVERSION_ATTRIBUTED"]);
  if (
    parsed.data.events.some((event) => serverOnlyTypes.has(event.eventType))
  ) {
    return NextResponse.json({ error: "Invalid event payload" }, { status: 400 });
  }

  const prisma = getPrisma();
  const result = await recordEngagementEvents(prisma, parsed.data);
  return NextResponse.json({ ok: true, ...result });
}
