import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Archive,
  BadgeCheck,
  BriefcaseBusiness,
  Eye,
  ExternalLink,
  FilePenLine,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Star,
  UsersRound,
  Wrench,
} from "lucide-react";
import { isLocale, type Locale } from "@/content/site";
import { hasPermission } from "@/lib/admin/permissions";
import { getAdminSessionUser } from "@/lib/admin/session";
import {
  getTeamAdminOverview,
  listTeamMembersAdmin,
  type TeamAdminListItem,
} from "@/lib/team/admin-data";
import {
  TEAM_PUBLICATION_LABELS,
  TEAM_RELATIONSHIP_LABELS,
  TEAM_RELATIONSHIP_TYPES,
  type TeamPublicationStatusValue,
  type TeamRelationshipTypeValue,
} from "@/lib/team/constants";
import { teamInputClass, teamLabelClass } from "@/components/admin/team/team-form-styles";

export const dynamic = "force-dynamic";

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

function formatDate(value: Date | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(value);
}

function statusTone(status: string) {
  if (status === "PUBLISHED") return "border-emerald-500/25 bg-emerald-500/10 text-emerald-300";
  if (status === "ARCHIVED") return "border-slate-500/30 bg-slate-500/10 text-slate-300";
  return "border-amber-500/25 bg-amber-500/10 text-amber-300";
}

function pageHref(
  locale: Locale,
  filters: { q: string; department: string; status: string; relationship: string; sort: string },
  page: number,
) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.department) params.set("department", filters.department);
  if (filters.status) params.set("status", filters.status);
  if (filters.relationship) params.set("relationship", filters.relationship);
  if (filters.sort) params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `/${locale}/admin/team${query ? `?${query}` : ""}`;
}

function StatCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof UsersRound;
  label: string;
  value: number | string;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-border/70 bg-background/70 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
        <Icon className="size-4 text-accent" aria-hidden="true" />
      </div>
      <p className="mt-2 text-2xl font-semibold text-primary">{value}</p>
      <p className="mt-0.5 text-xs text-muted">{detail}</p>
    </div>
  );
}

function MemberRow({
  locale,
  member,
  canManage,
}: {
  locale: Locale;
  member: TeamAdminListItem;
  canManage: boolean;
}) {
  const href = `/${locale}/admin/team/${member.id}`;
  const publicHref = `/${locale}/team/${member.slug}`;
  const statusLabel = TEAM_PUBLICATION_LABELS[member.status as TeamPublicationStatusValue] || member.status;
  return (
    <article className="rounded-2xl border border-border/70 bg-background/70 p-4 transition hover:border-accent/35">
      <div className="flex flex-wrap items-start gap-4">
        <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl border border-border bg-surface-strong">
          {member.profileImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={member.profileImageUrl} alt={member.displayName} className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full w-full place-items-center text-sm font-semibold text-muted">
              {member.displayName.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={href} className="text-base font-semibold text-primary hover:text-accent">
              {member.displayName}
            </Link>
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusTone(member.status)}`}>
              {statusLabel}
            </span>
            {member.isFounder ? (
              <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent">
                Founder
              </span>
            ) : null}
            {member.isFeatured ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                <Star className="size-3" aria-hidden="true" /> Featured
              </span>
            ) : null}
          </div>
          <p className="mt-1 break-words text-sm text-muted">
            {member.professionalTitleEn}
            {member.professionalTitleFr ? ` · ${member.professionalTitleFr}` : ""}
          </p>
          <p className="mt-1 break-all font-mono text-[11px] text-muted">/{member.slug}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span>
              {member.department ? `${member.department.nameEn} / ${member.department.nameFr}` : "No department"}
            </span>
            <span>· {TEAM_RELATIONSHIP_LABELS[member.relationshipType as TeamRelationshipTypeValue] || member.relationshipType}</span>
            <span>· {member._count.skills} skills</span>
            <span>· {member._count.experiences} roles</span>
            <span>· {member._count.portfolioItems} portfolio</span>
            <span>· {member._count.inquiries} inquiries</span>
          </div>
          <p className="mt-1 text-[11px] text-muted">
            Updated {formatDate(member.updatedAt)}
            {member.publishedAt ? ` · Published ${formatDate(member.publishedAt)}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={href}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition hover:border-accent/40 hover:text-primary"
          >
            {canManage ? <Pencil className="size-3.5" /> : <Eye className="size-3.5" />}
            {canManage ? "Edit" : "Open"}
          </Link>
          <Link
            href={`${href}/preview`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition hover:border-accent/40 hover:text-primary"
          >
            <Eye className="size-3.5" /> Preview
          </Link>
          {member.status === "PUBLISHED" && member.isPublished && !member.archivedAt ? (
            <Link
              href={publicHref}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <ExternalLink className="size-3.5" /> Public page
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default async function AdminTeamPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const query = await searchParams;

  const actor = await getAdminSessionUser();
  if (!actor) redirect(`/${locale}/admin`);
  if (!hasPermission(actor.permissions, "team.view")) redirect(`/${locale}/admin`);

  const canManage = hasPermission(actor.permissions, "team.manage");
  const filters = {
    q: firstValue(query.q).slice(0, 100),
    department: firstValue(query.department).slice(0, 60),
    status: firstValue(query.status).slice(0, 20),
    relationship: firstValue(query.relationship).slice(0, 40),
    sort: firstValue(query.sort).slice(0, 20),
  };
  const pageValue = Number.parseInt(firstValue(query.page), 10);
  const page = Number.isFinite(pageValue) && pageValue > 1 ? pageValue : 1;

  const [overview, list] = await Promise.all([
    getTeamAdminOverview(),
    listTeamMembersAdmin({
      q: filters.q,
      departmentId: filters.department,
      status: filters.status,
      relationshipType: filters.relationship,
      sort: filters.sort,
      page,
    }),
  ]);

  const hasFilters = Boolean(filters.q || filters.department || filters.status || filters.relationship || filters.sort);
  const deleted = firstValue(query.deleted) === "1";

  return (
    <div className="grid gap-5">
      {deleted ? (
        <div role="status" className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">
          The archived profile was permanently deleted.
        </div>
      ) : null}

      <div className="grid gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <StatCard icon={UsersRound} label="Profiles" value={overview.stats.total} detail="All records" />
        <StatCard icon={BadgeCheck} label="Published" value={overview.stats.published} detail="Visible publicly" />
        <StatCard icon={FilePenLine} label="Drafts" value={overview.stats.draft} detail="Not public" />
        <StatCard icon={Archive} label="Archived" value={overview.stats.archived} detail="Preserved, hidden" />
        <StatCard icon={Star} label="Featured" value={overview.stats.featured} detail="Highlighted publicly" />
        <StatCard icon={LayoutGrid} label="Departments" value={overview.stats.departments} detail="Directory groups" />
        <StatCard icon={Wrench} label="Skills" value={overview.stats.skills} detail="Reusable tags" />
      </div>

      <div className="rounded-2xl border border-border/70 bg-surface/50 p-4">
        <form method="get" action={`/${locale}/admin/team`} className="grid gap-3 lg:grid-cols-12 lg:items-end">
          <label className={`${teamLabelClass} lg:col-span-3`}>
            Search
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input name="q" defaultValue={filters.q} placeholder="Name, title or slug" className={`${teamInputClass} pl-9`} />
            </div>
          </label>
          <label className={`${teamLabelClass} lg:col-span-2`}>
            Department
            <select name="department" defaultValue={filters.department} className={teamInputClass}>
              <option value="">All departments</option>
              {overview.departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.nameEn}
                </option>
              ))}
            </select>
          </label>
          <label className={`${teamLabelClass} lg:col-span-2`}>
            Status
            <select name="status" defaultValue={filters.status} className={teamInputClass}>
              <option value="">All statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>
          <label className={`${teamLabelClass} lg:col-span-2`}>
            Relationship
            <select name="relationship" defaultValue={filters.relationship} className={teamInputClass}>
              <option value="">All types</option>
              {TEAM_RELATIONSHIP_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TEAM_RELATIONSHIP_LABELS[type]}
                </option>
              ))}
            </select>
          </label>
          <label className={`${teamLabelClass} lg:col-span-2`}>
            Sort
            <select name="sort" defaultValue={filters.sort} className={teamInputClass}>
              <option value="">Name (A–Z)</option>
              <option value="order">Manual order</option>
              <option value="created">Newest first</option>
            </select>
          </label>
          <div className="flex items-center gap-2 lg:col-span-1">
            <button type="submit" className="btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs">
              Apply
            </button>
          </div>
        </form>
        {hasFilters ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>
              Showing {list.items.length} of {list.total} profile{list.total === 1 ? "" : "s"}
            </span>
            <Link href={`/${locale}/admin/team`} className="font-semibold text-accent hover:underline">
              Clear filters
            </Link>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-primary">Professional profiles</h2>
        {canManage ? (
          <Link
            href={`/${locale}/admin/team/new`}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Plus className="size-4" /> New professional
          </Link>
        ) : null}
      </div>

      {list.items.length ? (
        <div className="grid gap-3">
          {list.items.map((member) => (
            <MemberRow key={member.id} locale={locale} member={member} canManage={canManage} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <BriefcaseBusiness className="mx-auto size-8 text-muted" aria-hidden="true" />
          <p className="mt-3 text-lg font-semibold text-primary">
            {hasFilters ? "No profiles match these filters." : "No professional profiles yet."}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            {hasFilters
              ? "Try a broader search or clear the filters to see every profile."
              : "Create a draft profile, add a biography and expertise, then publish it when ready. Nothing is public until you publish it."}
          </p>
          {canManage && !hasFilters ? (
            <Link href={`/${locale}/admin/team/new`} className="btn-primary mt-5 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm">
              <Plus className="size-4" /> Create the first profile
            </Link>
          ) : null}
        </div>
      )}

      {list.pageCount > 1 ? (
        <nav aria-label="Profile pages" className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: list.pageCount }, (_, index) => index + 1).map((number) => (
            <Link
              key={number}
              href={pageHref(locale, filters, number)}
              aria-current={number === list.page ? "page" : undefined}
              className={`grid size-9 place-items-center rounded-full border text-sm font-semibold transition ${
                number === list.page
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-muted hover:border-accent hover:text-primary"
              }`}
            >
              {number}
            </Link>
          ))}
        </nav>
      ) : null}

      {overview.departments.length ? (
        <div className="rounded-2xl border border-border/70 bg-surface/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-primary">Profiles by department</h2>
            <Link href={`/${locale}/admin/team/departments`} className="text-xs font-semibold text-accent hover:underline">
              Manage departments
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {overview.departments.map((department) => (
              <Link
                key={department.id}
                href={`/${locale}/admin/team?department=${department.id}`}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted transition hover:border-accent/40 hover:text-primary"
              >
                {department.nameEn}
                <span className="rounded-full bg-surface-strong px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                  {department.memberCount}
                </span>
                {!department.isActive ? <span className="text-[10px] text-amber-300">inactive</span> : null}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
