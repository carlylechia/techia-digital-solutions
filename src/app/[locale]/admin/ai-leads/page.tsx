import type { Metadata } from "next";
import { UserPlus } from "lucide-react";
import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { AdminSubpageHeader } from "@/components/admin/admin-subpage-header";
import { Logo } from "@/components/brand/Logo";
import { isLocale, type Locale } from "@/content/site";
import { authOptions } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin/session";
import { getErrorMessage, isPrismaSchemaDriftError } from "@/lib/prisma-errors";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";
  return {
    title: locale === "fr" ? "Leads IA · Admin · teChia" : "AI Leads · Admin · teChia",
    robots: { index: false, follow: false },
  };
}

const SCORE_COLORS: Record<string, string> = {
  HOT: "bg-red-500/10 text-red-400 border-red-500/20",
  WARM: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  COLD: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};

const STATUS_COLORS: Record<string, string> = {
  NEW: "bg-accent/10 text-accent border-accent/20",
  CONTACTED: "bg-green-500/10 text-green-400 border-green-500/20",
  QUALIFIED: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  CLOSED: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  CONVERTED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
};

export default async function AILeadsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;

  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return (
      <main className="min-h-dvh bg-background px-3 py-8 text-primary sm:px-4 sm:py-12">
        <section className="mx-auto mb-8 max-w-3xl text-center">
          <div className="mb-6 flex justify-center sm:mb-8">
            <Logo locale={locale} variant="horizontal" size="md" theme="auto" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Secure admin</p>
          <h1 className="mt-4 text-3xl font-semibold sm:text-4xl md:text-6xl">AI Leads</h1>
          <p className="mt-4 text-sm text-muted sm:text-base">
            Sign in to access the AI leads dashboard.
          </p>
        </section>
        <AdminLoginForm locale={locale} />
      </main>
    );
  }

  try {
    await requireAdmin("ai.leads.view");
  } catch {
    redirect("/admin");
  }

  const prisma = getPrisma();
  if (!prisma) {
    return (
      <main className="grid min-h-dvh place-items-center bg-background p-4 text-primary">
        <section className="max-w-xl rounded-lg border border-border bg-surface p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            Database unavailable
          </p>
          <h1 className="mt-3 text-3xl font-semibold">AI Leads cannot load yet.</h1>
          <p className="mt-3 text-muted">
            Set DATABASE_URL and run Prisma migrations to enable this view.
          </p>
        </section>
      </main>
    );
  }

  const sp = await searchParams;
  const scoreFilter = sp.score ?? "";
  const statusFilter = sp.status ?? "";
  const campaignFilter = sp.campaign ?? "";
  const serviceFilter = sp.service ?? "";
  const sourceFilter = sp.source ?? "";
  const searchFilter = (sp.q ?? "").trim();
  const fromFilter = sp.from ?? "";
  const toFilter = sp.to ?? "";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10));
  const pageSize = 20;

  const where: Record<string, unknown> = {};
  if (scoreFilter) where.leadScore = scoreFilter;
  if (statusFilter) where.status = statusFilter;
  if (campaignFilter) where.campaignName = { contains: campaignFilter, mode: "insensitive" };
  if (serviceFilter) where.serviceInterest = { contains: serviceFilter, mode: "insensitive" };
  if (sourceFilter) where.source = sourceFilter;
  if (searchFilter) {
    where.OR = [
      { name: { contains: searchFilter, mode: "insensitive" } },
      { email: { contains: searchFilter, mode: "insensitive" } },
      { companyName: { contains: searchFilter, mode: "insensitive" } },
      { projectSummary: { contains: searchFilter, mode: "insensitive" } },
    ];
  }
  if (fromFilter || toFilter) {
    const createdAt: Record<string, Date> = {};
    const fromDate = fromFilter ? new Date(`${fromFilter}T00:00:00`) : null;
    const toDate = toFilter ? new Date(`${toFilter}T23:59:59.999`) : null;
    if (fromDate && !Number.isNaN(fromDate.getTime())) createdAt.gte = fromDate;
    if (toDate && !Number.isNaN(toDate.getTime())) createdAt.lte = toDate;
    if (Object.keys(createdAt).length) where.createdAt = createdAt;
  }

  const result = await (async () => {
    try {
      const data = await Promise.all([
        prisma.aILead.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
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
            leadScore: true,
            status: true,
            source: true,
            campaignId: true,
            campaignName: true,
            entryPoint: true,
            triggerType: true,
            sourceUrl: true,
            visitorLocale: true,
            engagementMode: true,
            createdAt: true,
          },
        }),
        prisma.aILead.count({ where }),
      ]);

      return { data, error: null as unknown };
    } catch (error) {
      console.error("admin_ai_leads_load_failed", getErrorMessage(error));
      return { data: null, error };
    }
  })();

  if (!result.data) {
    const description = isPrismaSchemaDriftError(result.error, ["AILead"])
      ? "Run the latest Prisma migrations to create the AI agent tables for this dashboard."
      : "Check the database connection and latest AI agent migration, then reload this page.";

    return (
      <main className="grid min-h-dvh place-items-center bg-background p-4 text-primary">
        <section className="max-w-xl rounded-lg border border-border bg-surface p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            AI data unavailable
          </p>
          <h1 className="mt-3 text-3xl font-semibold">AI Leads cannot load yet.</h1>
          <p className="mt-3 text-muted">{description}</p>
        </section>
      </main>
    );
  }

  const [leads, total] = result.data;

  const totalPages = Math.ceil(total / pageSize);
  const baseHref = "/admin/ai-leads";

  const buildQuery = (overrides: Record<string, string | number | undefined> = {}) => {
    const params = new URLSearchParams();
    const values: Record<string, string | number | undefined> = {
      score: scoreFilter,
      status: statusFilter,
      campaign: campaignFilter,
      service: serviceFilter,
      source: sourceFilter,
      q: searchFilter,
      from: fromFilter,
      to: toFilter,
      page,
      ...overrides,
    };
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined || value === "" || (key === "page" && value === 1)) continue;
      params.set(key, String(value));
    }
    return params.toString();
  };
  const exportHref = `/api/admin/ai-leads/export?${buildQuery({ page: undefined })}`;

  return (
    <main className="min-h-dvh bg-background px-3 pb-28 pt-5 text-primary sm:px-4 sm:pb-12 sm:pt-8">
      <div className="mx-auto max-w-7xl">
        <AdminSubpageHeader
          locale={locale}
          eyebrow="AI tools"
          title="AI Leads"
          description={`Leads captured by the public AI consultant, scored for follow-up quality — ${total} total.`}
          icon={UserPlus}
        >
          <div className="grid gap-2">
            <div className="flex flex-wrap gap-2">
              {["", "HOT", "WARM", "COLD"].map((s) => (
                <a
                  key={s || "all-score"}
                  href={`${baseHref}?${buildQuery({ score: s, page: 1 })}`}
                  className={[
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    scoreFilter === s
                      ? "border-accent bg-accent text-[#001018]"
                      : "border-border bg-background/60 text-muted hover:border-accent/50 hover:text-accent",
                  ].join(" ")}
                >
                  {s || "All scores"}
                </a>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {["", "NEW", "CONTACTED", "QUALIFIED", "CLOSED", "CONVERTED"].map((s) => (
                <a
                  key={s || "all-status"}
                  href={`${baseHref}?${buildQuery({ status: s, page: 1 })}`}
                  className={[
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    statusFilter === s
                      ? "border-accent bg-accent text-[#001018]"
                      : "border-border bg-background/60 text-muted hover:border-accent/50 hover:text-accent",
                  ].join(" ")}
                >
                  {s || "All statuses"}
                </a>
              ))}
            </div>
            <form
              method="get"
              className="grid gap-1.5 sm:grid-cols-3 xl:grid-cols-6"
              aria-label="Filter AI leads"
            >
              {scoreFilter ? <input type="hidden" name="score" value={scoreFilter} /> : null}
              {statusFilter ? <input type="hidden" name="status" value={statusFilter} /> : null}
              <input
                name="campaign"
                defaultValue={campaignFilter}
                placeholder="Campaign"
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-primary placeholder:text-muted"
              />
              <input
                name="service"
                defaultValue={serviceFilter}
                placeholder="Service"
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-primary placeholder:text-muted"
              />
              <input
                name="source"
                defaultValue={sourceFilter}
                placeholder="Source"
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-primary placeholder:text-muted"
              />
              <input
                name="q"
                defaultValue={searchFilter}
                placeholder="Search name, email…"
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-primary placeholder:text-muted"
              />
              <input
                type="date"
                name="from"
                defaultValue={fromFilter}
                aria-label="From date"
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-primary"
              />
              <input
                type="date"
                name="to"
                defaultValue={toFilter}
                aria-label="To date"
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-primary"
              />
              <div className="flex flex-wrap gap-1.5 sm:col-span-3 xl:col-span-6">
                <button
                  type="submit"
                  className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Filter
                </button>
                <a
                  href={baseHref}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted hover:text-primary"
                >
                  Reset
                </a>
                <a
                  href={exportHref}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted hover:text-primary"
                >
                  Export CSV
                </a>
              </div>
            </form>
          </div>
        </AdminSubpageHeader>

        {/* Table */}
        <div className="admin-fade-in admin-scroll overflow-x-auto rounded-2xl border border-border/80 bg-surface/85 shadow-[0_20px_55px_-34px_rgba(8,20,36,0.5)] backdrop-blur-xl">
          <table className="w-full min-w-[980px] text-sm">
            <thead>
              <tr className="border-b border-border/70 bg-background/50 text-left">
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Name</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Email / Phone</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Company · Industry</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Service</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Campaign · Entry</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Budget · Timeline</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Score</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Status</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Created</th>
              </tr>
            </thead>
            <tbody>
              {leads.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-muted">
                    No AI leads found.
                  </td>
                </tr>
              )}
              {leads.map((lead) => (
                <tr key={lead.id} className="border-b border-border/50 transition-colors last:border-0 hover:bg-background/60">
                  <td className="px-4 py-3">
                    <a
                      href={`${baseHref}/${lead.id}`}
                      className="font-medium text-primary transition-colors hover:text-accent"
                    >
                      {lead.name || "—"}
                    </a>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    <div className="flex flex-col gap-0.5">
                      {lead.email ? (
                        <a href={`mailto:${lead.email}`} className="hover:text-accent transition-colors text-xs">
                          {lead.email}
                        </a>
                      ) : (
                        <span className="text-xs">—</span>
                      )}
                      {lead.phone && <span className="text-xs">{lead.phone}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs">{lead.companyName || "—"}</span>
                      {lead.industry && <span className="text-[11px] text-muted/70">{lead.industry}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-primary text-xs">{lead.serviceInterest}</td>
                  <td className="px-4 py-3 text-muted">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-primary">{lead.campaignName || "Direct"}</span>
                      <span className="text-[11px] text-muted/70">
                        {lead.entryPoint || lead.source}
                        {lead.triggerType ? ` · ${lead.triggerType}` : ""}
                      </span>
                      {lead.engagementMode && (
                        <span className="text-[10px] uppercase tracking-wide text-muted/60">
                          {lead.engagementMode}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs">{lead.budgetRange || "—"}</span>
                      {lead.timeline && <span className="text-[11px] text-muted/70">{lead.timeline}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={[
                        "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold uppercase",
                        SCORE_COLORS[lead.leadScore] ?? "bg-muted/10 text-muted border-muted/20",
                      ].join(" ")}
                    >
                      {lead.leadScore}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={[
                        "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                        STATUS_COLORS[lead.status] ?? "bg-muted/10 text-muted border-muted/20",
                      ].join(" ")}
                    >
                      {lead.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted text-xs">
                    {lead.createdAt.toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              {page > 1 && (
                <a
                  href={`${baseHref}?${buildQuery({ page: page - 1 })}`}
                  className="rounded-xl border border-border bg-background/70 px-3 py-1.5 text-sm font-medium text-primary transition-colors hover:border-accent"
                >
                  ← Previous
                </a>
              )}
              {page < totalPages && (
                <a
                  href={`${baseHref}?${buildQuery({ page: page + 1 })}`}
                  className="rounded-xl border border-border bg-background/70 px-3 py-1.5 text-sm font-medium text-primary transition-colors hover:border-accent"
                >
                  Next →
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
