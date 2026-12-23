import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireAdmin } from "@/lib/admin/session";
import { getPrisma } from "@/lib/prisma";
import { getErrorMessage, isPrismaSchemaDriftError } from "@/lib/prisma-errors";

export const dynamic = "force-dynamic";

const MAX_ROWS = 5000;

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = value instanceof Date ? value.toISOString() : String(value);
  // Neutralise spreadsheet formula injection before quoting.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Permission-checked CSV export of AI leads, honouring the same filters as
 * the admin list. Never public: requires a signed-in admin with ai.leads.view.
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await requireAdmin("ai.leads.view");
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const prisma = getPrisma();
  if (!prisma) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const sp = request.nextUrl.searchParams;
  const where: Record<string, unknown> = {};
  const score = sp.get("score")?.trim();
  const status = sp.get("status")?.trim();
  const campaign = sp.get("campaign")?.trim();
  const service = sp.get("service")?.trim();
  const source = sp.get("source")?.trim();
  const q = sp.get("q")?.trim();
  const from = sp.get("from")?.trim();
  const to = sp.get("to")?.trim();

  if (score) where.leadScore = score;
  if (status) where.status = status;
  if (campaign) where.campaignName = { contains: campaign, mode: "insensitive" };
  if (service) where.serviceInterest = { contains: service, mode: "insensitive" };
  if (source) where.source = source;
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { companyName: { contains: q, mode: "insensitive" } },
      { projectSummary: { contains: q, mode: "insensitive" } },
    ];
  }
  if (from || to) {
    const createdAt: Record<string, Date> = {};
    const fromDate = from ? new Date(`${from}T00:00:00`) : null;
    const toDate = to ? new Date(`${to}T23:59:59.999`) : null;
    if (fromDate && !Number.isNaN(fromDate.getTime())) createdAt.gte = fromDate;
    if (toDate && !Number.isNaN(toDate.getTime())) createdAt.lte = toDate;
    if (Object.keys(createdAt).length) where.createdAt = createdAt;
  }

  try {
    const leads = await prisma.aILead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: MAX_ROWS,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        companyName: true,
        industry: true,
        serviceInterest: true,
        budgetRange: true,
        timeline: true,
        projectSummary: true,
        leadScore: true,
        status: true,
        source: true,
        campaignId: true,
        campaignName: true,
        entryPoint: true,
        triggerType: true,
        sourceUrl: true,
        referrer: true,
        visitorLocale: true,
        engagementMode: true,
        contactConsent: true,
        marketingConsent: true,
        conversationId: true,
        createdAt: true,
      },
    });

    const headers = [
      "id",
      "createdAt",
      "name",
      "email",
      "phone",
      "company",
      "industry",
      "serviceInterest",
      "budgetRange",
      "timeline",
      "leadScore",
      "status",
      "source",
      "campaignId",
      "campaignName",
      "entryPoint",
      "triggerType",
      "sourceUrl",
      "referrer",
      "visitorLocale",
      "engagementMode",
      "contactConsent",
      "marketingConsent",
      "conversationId",
      "projectSummary",
    ];

    const rows = leads.map((lead) =>
      [
        lead.id,
        lead.createdAt,
        lead.name,
        lead.email,
        lead.phone,
        lead.companyName,
        lead.industry,
        lead.serviceInterest,
        lead.budgetRange,
        lead.timeline,
        lead.leadScore,
        lead.status,
        lead.source,
        lead.campaignId,
        lead.campaignName,
        lead.entryPoint,
        lead.triggerType,
        lead.sourceUrl,
        lead.referrer,
        lead.visitorLocale,
        lead.engagementMode,
        lead.contactConsent,
        lead.marketingConsent,
        lead.conversationId,
        lead.projectSummary,
      ]
        .map(csvCell)
        .join(","),
    );

    const csv = [headers.map(csvCell).join(","), ...rows].join("\r\n");
    const filename = `ai-leads-${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[ai-leads-export] failed", getErrorMessage(error));
    if (isPrismaSchemaDriftError(error, ["AILead"])) {
      return NextResponse.json(
        { error: "Run the latest Prisma migrations first." },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
