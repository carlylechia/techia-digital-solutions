import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Languages } from "lucide-react";
import { isLocale, type Locale } from "@/content/site";
import { hasPermission } from "@/lib/admin/permissions";
import { getAdminSessionUser } from "@/lib/admin/session";
import { getTeamMemberPreviewRow } from "@/lib/team/admin-data";
import {
  TEAM_PUBLICATION_LABELS,
  type TeamPublicationStatusValue,
} from "@/lib/team/constants";
import { toPublicTeamProfile } from "@/lib/team/localize";
import { TeamProfile } from "@/components/team/team-profile";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

function statusTone(status: string) {
  if (status === "PUBLISHED") return "border-emerald-500/25 bg-emerald-500/10 text-emerald-300";
  if (status === "ARCHIVED") return "border-slate-500/30 bg-slate-500/10 text-slate-300";
  return "border-amber-500/25 bg-amber-500/10 text-amber-300";
}

export default async function TeamMemberPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: rawLocale, id } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const query = await searchParams;

  const actor = await getAdminSessionUser();
  if (!actor) redirect(`/${locale}/admin`);
  if (!hasPermission(actor.permissions, "team.view")) redirect(`/${locale}/admin`);

  const row = await getTeamMemberPreviewRow(id);
  if (!row) notFound();

  const langParam = firstValue(query.lang);
  const previewLocale: Locale = langParam === "en" || langParam === "fr" ? langParam : locale;
  const profile = toPublicTeamProfile(previewLocale, row);
  const isPublic = row.status === "PUBLISHED" && row.isPublished && !row.archivedAt;
  const statusLabel = TEAM_PUBLICATION_LABELS[row.status as TeamPublicationStatusValue] || row.status;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${locale}/admin/team/${row.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-primary"
        >
          <ArrowLeft className="size-3.5" /> Back to editor
        </Link>
        <nav
          aria-label="Preview language"
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface p-1 text-xs font-semibold"
        >
          <span className="inline-flex items-center gap-1.5 px-2 py-1 text-muted">
            <Languages className="size-3.5" aria-hidden="true" />
            Preview
          </span>
          {(["en", "fr"] as const).map((targetLocale) => {
            const active = previewLocale === targetLocale;
            return (
              <Link
                key={targetLocale}
                href={`/${locale}/admin/team/${row.id}/preview?lang=${targetLocale}`}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-2.5 py-1 uppercase transition ${
                  active
                    ? "bg-accent/15 text-accent"
                    : "text-muted hover:bg-background/70 hover:text-primary"
                }`}
              >
                {targetLocale}
              </Link>
            );
          })}
        </nav>
      </div>

      <div
        role="status"
        className="rounded-2xl border border-border/70 bg-surface/60 p-4 text-sm"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
            {isPublic ? (
              <Eye className="size-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <EyeOff className="size-4 text-amber-300" aria-hidden="true" />
            )}
            {isPublic ? "Public preview" : "Private preview"}
          </span>
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusTone(row.status)}`}>
            {statusLabel}
          </span>
          {!row.isPublished ? (
            <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-semibold text-muted">
              isPublished: off
            </span>
          ) : null}
          {row.archivedAt ? (
            <span className="rounded-full border border-slate-500/30 bg-slate-500/10 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
              Archived
            </span>
          ) : null}
        </div>
        <p className="mt-2 text-xs leading-6 text-muted">
          {isPublic
            ? "This profile is live on the public team directory. Preview language is independent from the visitor's language preference."
            : "This profile is not visible on the public site. Only signed-in administrators with team access can see this preview."}
        </p>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-border/70 bg-background/40">
        <TeamProfile
          locale={previewLocale}
          profile={profile}
          showBackLink={false}
        />
      </div>
    </div>
  );
}
