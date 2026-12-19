import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Target } from "lucide-react";
import { AdminSectionBreadcrumbs } from "@/components/admin/admin-section-breadcrumbs";
import { AdminSubpageHeader } from "@/components/admin/admin-subpage-header";
import { isLocale } from "@/content/site";
import { getPrisma } from "@/lib/prisma";
import { getOutreachActor } from "@/lib/outreach/auth";
import { reviewQueueWhere } from "@/lib/outreach/queries";
import { OutreachNavLinks } from "@/components/admin/outreach/outreach-nav-links";

/**
 * Outreach section layout.
 *
 * The guard is identical in shape to the editorial admin layout: locale
 * validation, admin session, then the `outreach.view` permission. There is no
 * second authentication system and no client-side-only protection — every server
 * action and API route re-checks independently.
 */

export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };
export const dynamic = "force-dynamic";

export default async function AdminOutreachLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const actor = await getOutreachActor();
  if (!actor) redirect(`/${locale}/admin`);
  if (!actor.canView && actor.roleLevel < 100) redirect(`/${locale}/admin`);

  const prisma = getPrisma();
  // The badge must count exactly the messages the review page can act on.
  // Hidden drafts (prospect no longer qualified) are exposed separately on the
  // review page instead of inflating this number.
  const reviewCount = prisma
    ? await prisma.outreachMessage.count({ where: reviewQueueWhere() }).catch(() => 0)
    : 0;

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
          eyebrow="SME outreach engine"
          title="Outreach console"
          description="Discover local businesses, score their digital opportunity from evidence, review every message before it leaves, and track replies and meetings. Autonomous sending is off by default."
          icon={Target}
          maxWidth="container"
        >
          <div className="rounded-2xl border border-border/70 bg-background/60 px-4 py-3 text-xs text-muted backdrop-blur">
            <p className="font-semibold text-primary">{actor.email}</p>
            <p className="mt-0.5">
              {actor.role} · {actor.canSend ? "can send" : "cannot send"}
            </p>
          </div>
        </AdminSubpageHeader>

        <div className="grid gap-3 rounded-2xl border border-border/60 bg-surface/50 p-3 backdrop-blur">
          <AdminSectionBreadcrumbs locale={locale} />
          <OutreachNavLinks reviewCount={reviewCount} />
        </div>

        <div className="admin-fade-in min-w-0">{children}</div>
      </section>
    </main>
  );
}
