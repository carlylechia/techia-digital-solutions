import Link from "next/link";
import { BarChart3, BookOpen, FileText, FolderKanban, Images, LogIn, Settings, UserRound, Users } from "lucide-react";
import { hasPermission } from "@/lib/admin/permissions";
import { canUseGeneralAdmin, type BlogSessionUser } from "@/lib/blog/auth";
import type { BlogLocale } from "@/lib/blog/constants";
import { BlogSignOutButton } from "./blog-sign-out-button";

export function BlogWorkspaceShell({
  locale,
  user,
  children,
  title,
  description,
  mode,
}: {
  locale: BlogLocale;
  user: BlogSessionUser;
  children: React.ReactNode;
  title: string;
  description?: string;
  mode: "writer" | "admin";
}) {
  const canWriters = hasPermission(user.permissions, "blog.writers.manage");
  const canCategories = hasPermission(user.permissions, "blog.categories.manage");
  const canMedia = hasPermission(user.permissions, "blog.media.manage");
  const canAudit = hasPermission(user.permissions, "blog.audit.view");
  const canAccessOperations = canUseGeneralAdmin(user);
  const isBlogOnly = mode === "admin" && !canAccessOperations;
  const base = mode === "admin" ? `/${locale}/admin/blog` : `/${locale}/writer`;
  const links = [
    { href: base, label: mode === "admin" ? "Overview" : "My workspace", icon: BarChart3 },
    { href: `${base}/posts`, label: "Posts", icon: FileText },
    ...(mode === "writer" ? [{ href: `${base}/profile`, label: "Author profile", icon: Users }] : []),
    ...(mode === "admin" && canWriters ? [{ href: `${base}/writers`, label: "Writers", icon: Users }] : []),
    ...(mode === "admin" && canCategories ? [{ href: `${base}/categories`, label: "Categories", icon: FolderKanban }] : []),
    ...(mode === "admin" && canCategories ? [{ href: `${base}/tags`, label: "Tags", icon: BookOpen }] : []),
    ...(mode === "admin" && canMedia ? [{ href: `${base}/media`, label: "Media", icon: Images }] : []),
    ...(mode === "admin" && canAudit ? [{ href: `${base}/audit`, label: "Audit log", icon: Settings }] : []),
  ];

  return (
    <main className="min-h-dvh bg-background text-primary">
      <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
        <aside className="border-b border-border bg-surface-strong/50 p-4 lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:overscroll-contain lg:border-b-0 lg:border-r lg:p-6 scroll-pane">
          <div className="flex items-center justify-between gap-3 lg:block"><Link href={base} className="flex items-center gap-2 text-lg font-semibold tracking-tight"><span className="grid size-9 place-items-center rounded-xl bg-cyan-400/10 text-accent"><BookOpen className="size-5" /></span>Editorial Studio</Link><div className="lg:hidden"><BlogSignOutButton callbackUrl={mode === "admin" ? `/${locale}/admin` : `/${locale}/writer`} /></div></div>
          <p className="mt-3 hidden text-xs leading-5 text-muted lg:block">teChia Digital Solutions<br />Digitalize. Simplify. Grow.</p>
          <nav className="mt-5 grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1" aria-label="Editorial navigation">{links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-accent/10 hover:text-primary"><Icon className="size-4" />{label}</Link>)}</nav>
          <nav className="mt-5 border-t border-border pt-5" aria-label="Workspace language">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Workspace language</p>
            <div className="flex gap-1">
              {(["en", "fr"] as const).map((value) => (
                <Link
                  key={value}
                  href={base.replace(`/${locale}/`, `/${value}/`)}
                  aria-current={value === locale ? "true" : undefined}
                  className={`flex-1 rounded-xl px-3 py-2 text-center text-xs font-semibold transition ${value === locale ? "bg-accent/10 text-accent" : "text-muted hover:bg-accent/10 hover:text-primary"}`}
                >
                  {value === "fr" ? "Français" : "English"}
                </Link>
              ))}
            </div>
          </nav>
          <div className="mt-6 hidden border-t border-border pt-5 lg:block"><p className="truncate text-sm font-semibold text-primary">{user.name}</p><p className="mt-1 truncate text-xs text-muted">{user.email}</p><p className="mt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-accent">{isBlogOnly ? "Blog editor access" : mode === "admin" ? "Editorial admin" : "Writer access"}</p>{mode === "admin" ? <Link href={`/${locale}/admin/profile`} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-border bg-background/70 px-3 py-2 text-xs font-semibold text-muted transition hover:border-accent/40 hover:text-primary"><UserRound className="size-3.5" />My admin profile</Link> : null}<div className="mt-3"><BlogSignOutButton callbackUrl={mode === "admin" ? `/${locale}/admin` : `/${locale}/writer`} /></div></div>
          {mode === "admin" && canAccessOperations ? <Link href={`/${locale}/admin`} className="mt-5 hidden items-center gap-2 text-xs text-muted hover:text-accent lg:inline-flex"><LogIn className="size-3.5" />Operations workspace</Link> : null}
        </aside>
        <section className={`min-w-0 flex-1 px-4 py-7 sm:px-7 lg:px-10 lg:py-10 ${mode === "admin" ? "pb-28 lg:pb-10" : ""}`}><div className="mx-auto max-w-7xl"><header className="mb-8"><p className="eyebrow">{mode === "admin" ? "Editorial control room" : "Writer workspace"}</p><h1 className="mt-2 text-balance text-[clamp(1.8rem,3.4vw,2.5rem)] font-semibold tracking-tight">{title}</h1>{description ? <p className="mt-3 max-w-3xl text-sm leading-7 text-muted sm:text-base">{description}</p> : null}{mode === "admin" && !canAccessOperations ? <div className="mt-4 flex flex-wrap gap-2"><Link href={`/${locale}/admin/profile`} className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent"><UserRound className="size-3.5" />My profile</Link></div> : null}</header>{children}</div></section>
      </div>
    </main>
  );
}
