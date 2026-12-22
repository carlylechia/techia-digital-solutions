import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowUpRight, Plus, UsersRound } from "lucide-react";
import { AdminSectionBreadcrumbs } from "@/components/admin/admin-section-breadcrumbs";
import { AdminSubpageHeader } from "@/components/admin/admin-subpage-header";
import { TeamAdminNav } from "@/components/admin/team/TeamAdminNav";
import { isLocale } from "@/content/site";
import { hasPermission } from "@/lib/admin/permissions";
import { getAdminSessionUser } from "@/lib/admin/session";

export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };
export const dynamic = "force-dynamic";

export default async function AdminTeamLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const actor = await getAdminSessionUser();
  if (!actor) redirect(`/${locale}/admin`);
  if (!hasPermission(actor.permissions, "team.view")) redirect(`/${locale}/admin`);

  const canManage = hasPermission(actor.permissions, "team.manage");

  return (
    <main className="page-frame relative min-h-dvh overflow-x-clip px-3 pb-28 pt-5 text-primary sm:px-4 sm:pb-12 sm:pt-8">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-24 top-0 size-72 rounded-full bg-accent-2/12 blur-3xl" />
        <div className="absolute right-0 top-24 size-80 rounded-full bg-accent-3/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 size-96 rounded-full bg-emerald-400/8 blur-3xl" />
      </div>

      <section className="container relative grid gap-5">
        <AdminSubpageHeader
          locale={locale}
          eyebrow="Team & Professionals"
          title="Professional directory"
          description="Manage bilingual professional profiles, departments and skills. Public pages only ever show published, non-archived profiles."
          icon={UsersRound}
          maxWidth="container"
          actions={
            <>
              <Link
                href={`/${locale}/team`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/60 px-3 py-1.5 text-xs font-semibold text-muted backdrop-blur transition hover:border-accent/40 hover:text-primary"
              >
                View public team
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
              {canManage ? (
                <Link
                  href={`/${locale}/admin/team/new`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent/20"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  New professional
                </Link>
              ) : null}
            </>
          }
        >
          <div className="rounded-2xl border border-border/70 bg-background/60 px-4 py-3 text-xs text-muted backdrop-blur">
            <p className="font-semibold text-primary">{actor.name || actor.email}</p>
            <p className="mt-0.5 break-all">{actor.email}</p>
            <p className="mt-1 font-semibold uppercase tracking-[0.12em] text-accent">
              {actor.roleLabel || actor.role}
            </p>
          </div>
        </AdminSubpageHeader>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/60 bg-surface/50 px-3 py-2 backdrop-blur">
          <AdminSectionBreadcrumbs locale={locale} />
          <TeamAdminNav locale={locale} />
        </div>

        <div className="admin-fade-in min-w-0">{children}</div>
      </section>
    </main>
  );
}
