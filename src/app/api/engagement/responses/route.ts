import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { hashIp } from "@/lib/ai/ip-hash";
import { checkRateLimit, requestIp } from "@/lib/rate-limit";
import { recordEngagementResponse } from "@/lib/engagement/service";
import { engagementResponseSchema } from "@/lib/engagement/validation";

export const dynamic = "force-dynamic";

/**
 * Stores structured answers from a configured question flow. Answers are
 * anonymous unless the visitor later submits the lead form, at which point the
 * conversation (not this endpoint) carries the contact details.
 */
export async function POST(request: NextRequest) {
  const ipHash = hashIp(requestIp(request.headers));
  const limit = checkRateLimit(`engagement-responses:${ipHash}`, 20, 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = engagementResponseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid response payload" }, { status: 400 });
  }

  const prisma = getPrisma();
  if (!prisma) {
    return NextResponse.json({ ok: true, responseId: null });
  }

  const responseId = await recordEngagementResponse(prisma, parsed.data);
  if (!responseId) {
    return NextResponse.json(
      { error: "This campaign is no longer available." },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true, responseId });
}
