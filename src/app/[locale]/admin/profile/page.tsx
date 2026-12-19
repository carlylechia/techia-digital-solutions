import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, LayoutDashboard, ShieldCheck, Sparkles } from "lucide-react";
import { AdminAvatar } from "@/components/admin/admin-avatar";
import { AdminProfileWorkspace, type ProfileUser } from "@/components/admin/admin-profile-workspace";
import { hasPermission } from "@/lib/admin/permissions";
import { getAdminSessionUser } from "@/lib/admin/session";
import { isLocale, type Locale } from "@/content/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My profile · Admin · teChia",
  robots: { index: false, follow: false, nocache: true },
};

function resolveWorkspaceHref(locale: Locale, permissions: string[]) {
  if (hasPermission(permissions, "dashboard.view")) return `/${locale}/admin`;
  if (hasPermission(permissions, "blog.dashboard.view")) return `/${locale}/admin/blog`;
  if (hasPermission(permissions, "outreach.view")) return `/${locale}/admin/outreach`;
  return `/${locale}/admin`;
}

export default async function AdminProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;

  const actor = await getAdminSessionUser();
  if (!actor) redirect(`/${locale}/admin`);

  const workspaceHref = resolveWorkspaceHref(locale, actor.permissions);
  const user: ProfileUser = {
    id: actor.id,
    name: actor.name || null,
    email: actor.email,
    role: actor.role,
    roleLabel: actor.roleLabel || actor.role.replace(/_/g, " "),
    roleLevel: actor.roleLevel,
    jobTitle: actor.jobTitle || null,
    phone: actor.phone || null,
    bio: actor.bio || null,
    avatarUrl: actor.avatarUrl || null,
    lastLoginAt: actor.lastLoginAt ? actor.lastLoginAt.toISOString() : null,
    createdAt: actor.createdAt ? actor.createdAt.toISOString() : null,
    passwordChangedAt: actor.passwordChangedAt ? actor.passwordChangedAt.toISOString() : null,
    permissionCount: actor.permissions.length,
  };

  return (
    <main className="relative min-h-dvh overflow-x-clip bg-background px-3 pb-28 pt-4 text-primary sm:px-5 sm:pt-6 lg:pb-10 lg:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-24 top-0 size-72 rounded-full bg-accent-2/15 blur-3xl" />
        <div className="absolute right-0 top-20 size-80 rounded-full bg-accent-3/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 size-96 rounded-full bg-emerald-400/10 blur-3xl" />
      </div>

      <div className="mx-auto grid w-full max-w-[88rem] gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={workspaceHref}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-3.5 py-2 text-sm font-semibold text-muted backdrop-blur-xl transition hover:border-accent/40 hover:text-primary"
          >
            <ArrowLeft className="size-4" />
            Back to workspace
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
            <ShieldCheck className="size-3.5" />
            Secure admin profile
          </span>
        </div>

        <header className="gradient-border relative overflow-hidden rounded-[2rem]">
          <div className="elevated-panel relative overflow-hidden p-5 sm:p-7">
            <div className="pointer-events-none absolute inset-0 -z-10 opacity-70" aria-hidden="true">
              <div className="absolute -right-20 -top-24 size-72 rounded-full bg-accent-2/20 blur-3xl" />
              <div className="absolute -bottom-28 left-1/4 size-72 rounded-full bg-accent-3/12 blur-3xl" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div className="flex min-w-0 items-center gap-4">
                <AdminAvatar
                  name={actor.name}
                  email={actor.email}
                  src={actor.avatarUrl}
                  size="lg"
                  className="hidden sm:inline-grid"
                />
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
                    <Sparkles className="size-3.5" /> Account &amp; security
                  </p>
                  <h1 className="mt-1.5 text-balance text-[clamp(1.9rem,4vw,2.8rem)] font-semibold leading-[1.05] tracking-tight text-primary">
                    {actor.name || "Your admin profile"}
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                    Personalize how you appear across the teChia operations workspace, update your contact details, and keep your sign-in credentials fresh.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-2xl border border-border bg-background/70 px-3.5 py-2.5 text-sm font-semibold text-primary backdrop-blur-xl">
                  <LayoutDashboard className="size-4 text-accent" />
                  {actor.roleLabel || actor.role.replace(/_/g, " ")}
                </span>
              </div>
            </div>
          </div>
        </header>

        <AdminProfileWorkspace locale={locale} user={user} />
      </div>
    </main>
  );
}
