import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Users } from "lucide-react";
import { AdminSectionBreadcrumbs } from "@/components/admin/admin-section-breadcrumbs";
import { AdminSubpageHeader } from "@/components/admin/admin-subpage-header";
import { isLocale } from "@/content/site";
import { getAdminSessionUser } from "@/lib/admin/session";
import { hasPermission } from "@/lib/admin/permissions";

export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };
export const dynamic = "force-dynamic";

export default async function AdminCrmLayout({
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
  if (!hasPermission(actor.permissions, "crm.manage")) redirect(`/${locale}/admin`);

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
          eyebrow="Back-office CRM"
          title="Contacts and conversations"
          description="Add contacts, keep every email in one thread, draft with AI and send a professional reply without leaving the workspace."
          icon={Users}
          maxWidth="container"
        >
          <div className="rounded-2xl border border-border/70 bg-background/60 px-4 py-3 text-xs text-muted backdrop-blur">
            <p className="font-semibold text-primary">{actor.name || actor.email}</p>
            <p className="mt-0.5 break-all">{actor.email}</p>
            <p className="mt-1 font-semibold uppercase tracking-[0.12em] text-accent">
              {actor.roleLabel || actor.role}
            </p>
          </div>
        </AdminSubpageHeader>

        <div className="min-w-0 rounded-2xl border border-border/60 bg-surface/50 px-3 py-2 backdrop-blur">
          <AdminSectionBreadcrumbs locale={locale} />
        </div>

        <div className="admin-fade-in min-w-0">{children}</div>
      </section>
    </main>
  );
}
