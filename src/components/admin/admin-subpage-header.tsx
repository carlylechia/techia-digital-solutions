import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Cohesive glass header used by admin subpages (CRM, outreach, AI dashboards)
 * so every section shares the same back navigation, profile shortcut and
 * responsive title layout.
 */
export function AdminSubpageHeader({
  locale,
  eyebrow,
  title,
  description,
  icon: Icon,
  actions,
  children,
  backHref,
  backLabel = "Admin workspace",
  maxWidth = "max-w-7xl",
}: {
  locale: string;
  eyebrow: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  children?: ReactNode;
  backHref?: string;
  backLabel?: string;
  maxWidth?: "max-w-7xl" | "max-w-[88rem]" | "container";
}) {
  const widthClass = maxWidth === "container" ? "w-full" : maxWidth;

  return (
    <header className={`mb-6 ${widthClass} admin-fade-in`}>
      <div className="gradient-border overflow-hidden rounded-[1.75rem]">
        <div className="elevated-panel relative overflow-hidden p-5 sm:p-6 md:p-7">
          <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
            <div className="absolute -right-16 -top-20 size-56 rounded-full bg-accent-2/15 blur-3xl" />
            <div className="absolute -bottom-24 left-1/4 size-56 rounded-full bg-accent-3/10 blur-3xl" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href={backHref ?? `/${locale}/admin`}
              className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/60 px-3 py-1.5 text-xs font-semibold text-muted backdrop-blur transition hover:border-accent/40 hover:text-primary"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              {backLabel}
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {actions}
              <Link
                href={`/${locale}/admin/profile`}
                className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent/20"
              >
                <UserRound className="size-3.5" aria-hidden="true" />
                My profile
              </Link>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
                {Icon ? <Icon className="size-3.5 shrink-0" aria-hidden="true" /> : null}
                {eyebrow}
              </p>
              <h1 className="mt-2 text-balance text-[clamp(1.7rem,3.4vw,2.5rem)] font-semibold leading-[1.08] tracking-tight text-primary">
                {title}
              </h1>
              {description ? (
                <p className="mt-2 max-w-3xl text-sm leading-7 text-muted">{description}</p>
              ) : null}
            </div>
            {children ? <div className="min-w-0 shrink-0">{children}</div> : null}
          </div>
        </div>
      </div>
    </header>
  );
}
