import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { AdminBonusClaimsWorkspace } from "@/components/admin/admin-bonus-claims-workspace";
import { isLocale, type Locale } from "@/content/site";
import { loadAdminCourseBonusClaims, loadAdminCourseBonusClaimSummary } from "@/lib/admin/courseBonusClaims";
import { hasPermission } from "@/lib/admin/permissions";
import { getAdminSessionUser } from "@/lib/admin/session";
import { getPrisma } from "@/lib/prisma";
import { createMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";

  return {
    ...createMetadata({
      locale,
      title: "Academy Bonus Claims Admin",
      description:
        "Review academy buyer bonus claims, verify proof, and deliver requested bonus files.",
      path: "/admin/bonus-claims",
    }),
    robots: { index: false, follow: false },
  };
}

export default async function AdminBonusClaimsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;

  const actor = await getAdminSessionUser();
  if (!actor) {
    redirect(`/${locale}/admin`);
  }

  if (!hasPermission(actor.permissions, "bonus_claims.manage")) {
    redirect(`/${locale}/admin`);
  }

  const prisma = getPrisma();
  if (!prisma) {
    return (
      <main className="grid min-h-dvh place-items-center bg-background p-4 text-primary">
        <section className="gradient-border max-w-xl rounded-[1.75rem]">
          <div className="elevated-panel p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
              Database unavailable
            </p>
            <h1 className="mt-3 text-3xl font-semibold">
              Academy bonus claims are temporarily unavailable.
            </h1>
            <p className="mt-3 text-muted">
              Restore database connectivity to review buyer proof and deliver
              bonus resources.
            </p>
          </div>
        </section>
      </main>
    );
  }

  const [claims, summary] = await Promise.all([
    loadAdminCourseBonusClaims(prisma),
    loadAdminCourseBonusClaimSummary(prisma),
  ]);

  return (
    <main className="page-frame relative min-h-dvh overflow-x-clip bg-background px-3 pb-28 pt-5 text-primary sm:px-4 sm:pb-12 sm:pt-8">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-24 top-0 size-72 rounded-full bg-accent-2/12 blur-3xl" />
        <div className="absolute right-0 top-24 size-80 rounded-full bg-accent-3/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 size-96 rounded-full bg-emerald-400/8 blur-3xl" />
      </div>

      <section className="container relative grid gap-6">
        <div className="gradient-border rounded-[2rem] admin-fade-in">
          <div className="elevated-panel p-5 sm:p-7 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href={`/${locale}/admin`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/60 px-3 py-1.5 text-xs font-semibold text-muted backdrop-blur transition hover:border-accent/40 hover:text-primary"
              >
                <ArrowLeft className="size-3.5" />
                Back to admin workspace
              </Link>
              <Link
                href={`/${locale}/admin/profile`}
                className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent/20"
              >
                <UserRound className="size-3.5" />
                My profile
              </Link>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
                  teChia Digital Academy
                </p>
                <h1 className="mt-3 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.05] tracking-tight">
                  Buyer bonus claims inbox
                </h1>
                <p className="mt-4 max-w-3xl text-sm leading-7 text-muted sm:text-base">
                  Every buyer proof submission lands here for manual
                  verification. From this screen you can review the order proof,
                  confirm the request, email all requested bonus files, and open
                  a WhatsApp delivery bundle with secure access links.
                </p>
              </div>

              <div className="rounded-[1.45rem] border border-cyan-500/20 bg-cyan-500/[0.08] p-5 text-sm leading-7 text-cyan-100">
                Email delivery is fully automated from this panel. WhatsApp
                delivery opens a ready-to-send message containing the secure
                buyer-specific bonus links.
              </div>
            </div>
          </div>
        </div>

        <AdminBonusClaimsWorkspace
          locale={locale}
          claims={claims}
          summary={summary}
        />
      </section>
    </main>
  );
}
