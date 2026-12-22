"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { UsersRound } from "lucide-react";
import type { Locale } from "@/content/site";
import { teamCopy } from "@/lib/team/copy";
import { getTeamInquiryHref } from "@/lib/team/constants";
import type { PublicTeamCard } from "@/lib/team/localize";
import { cn } from "@/lib/utils";
import { TeamMemberCard } from "./team-member-card";

export type TeamDirectoryDepartment = {
  slug: string;
  name: string;
  count: number;
};

export function TeamDirectory({
  locale,
  members,
  departments,
}: {
  locale: Locale;
  members: PublicTeamCard[];
  departments: TeamDirectoryDepartment[];
}) {
  const copy = teamCopy[locale];
  const [activeDepartment, setActiveDepartment] = useState<string>("all");

  const filtered = useMemo(
    () =>
      activeDepartment === "all"
        ? members
        : members.filter((member) => member.department?.slug === activeDepartment),
    [activeDepartment, members],
  );

  if (!members.length) {
    return (
      <div className="rounded-[1.75rem] border border-dashed border-border p-8 text-center sm:p-12">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-border bg-surface-strong text-accent">
          <UsersRound className="size-5" aria-hidden="true" />
        </span>
        <h3 className="mt-4 text-xl font-semibold text-primary">{copy.directory.emptyTitle}</h3>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-muted">{copy.directory.emptyBody}</p>
        <Link href={getTeamInquiryHref(locale, "")} className="btn-primary mt-5 inline-flex px-5 py-2.5">
          {copy.profile.ctaAction}
        </Link>
      </div>
    );
  }

  const countLabel = `${filtered.length} ${filtered.length === 1 ? copy.directory.resultsOne : copy.directory.resultsMany}`;

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-4 rounded-[1.5rem] border border-border/70 bg-surface-strong/50 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{copy.directory.filterLabel}</p>
          <p className="text-xs font-medium text-muted" aria-live="polite">{countLabel}</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={copy.directory.filterLabel}>
          <button
            type="button"
            aria-pressed={activeDepartment === "all"}
            onClick={() => setActiveDepartment("all")}
            className={cn(
              "rounded-full border px-3.5 py-2 text-xs font-semibold transition",
              activeDepartment === "all"
                ? "border-accent bg-accent/15 text-accent"
                : "border-border bg-background/60 text-muted hover:border-accent/50 hover:text-primary",
            )}
          >
            {copy.directory.allLabel}
            <span className="ml-1.5 text-[10px] opacity-75">{members.length}</span>
          </button>
          {departments.map((department) => (
            <button
              key={department.slug}
              type="button"
              aria-pressed={activeDepartment === department.slug}
              onClick={() => setActiveDepartment(department.slug)}
              className={cn(
                "rounded-full border px-3.5 py-2 text-xs font-semibold transition",
                activeDepartment === department.slug
                  ? "border-accent bg-accent/15 text-accent"
                  : "border-border bg-background/60 text-muted hover:border-accent/50 hover:text-primary",
              )}
            >
              {department.name}
              <span className="ml-1.5 text-[10px] opacity-75">{department.count}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((member) => (
            <TeamMemberCard key={member.id} locale={locale} member={member} />
          ))}
        </div>
      ) : (
        <div className="rounded-[1.75rem] border border-dashed border-border p-8 text-center sm:p-10">
          <h3 className="text-lg font-semibold text-primary">{copy.directory.emptyFilterTitle}</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">{copy.directory.emptyFilterBody}</p>
          <button
            type="button"
            onClick={() => setActiveDepartment("all")}
            className="btn-secondary mt-5 inline-flex px-5 py-2.5"
          >
            {copy.directory.emptyFilterAction}
          </button>
        </div>
      )}
    </div>
  );
}
