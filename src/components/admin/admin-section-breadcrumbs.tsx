"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, ChevronRight, LayoutDashboard, Target, UserRound, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminSectionBreadcrumbs({ locale }: { locale: string }) {
  const pathname = usePathname() || "";
  const inCrm = pathname.startsWith(`/${locale}/admin/crm`);
  const inOutreach = pathname.startsWith(`/${locale}/admin/outreach`);
  const inTeam = pathname.startsWith(`/${locale}/admin/team`);
  const inProfile = pathname.startsWith(`/${locale}/admin/profile`);

  const crumbs: Array<{
    href: string;
    label: string;
    icon: typeof LayoutDashboard;
    active: boolean;
  }> = [
    { href: `/${locale}/admin`, label: "Admin workspace", icon: LayoutDashboard, active: false },
    ...(inCrm ? [{ href: `/${locale}/admin/crm`, label: "CRM contacts", icon: Users, active: true }] : []),
    ...(inOutreach ? [{ href: `/${locale}/admin/outreach`, label: "Outreach console", icon: Target, active: true }] : []),
    ...(inTeam ? [{ href: `/${locale}/admin/team`, label: "Team & professionals", icon: BriefcaseBusiness, active: true }] : []),
    { href: `/${locale}/admin/profile`, label: "My profile", icon: UserRound, active: inProfile },
  ];

  return (
    <nav
      aria-label="Admin sections"
      className="admin-scroll -mx-1 flex max-w-full items-center gap-1.5 overflow-x-auto px-1 pb-0.5 text-xs"
    >
      {crumbs.map((crumb, index) => {
        const Icon = crumb.icon;
        return (
          <span key={crumb.href} className="inline-flex shrink-0 items-center gap-1.5">
            {index > 0 ? <ChevronRight className="size-3 shrink-0 text-muted" aria-hidden="true" /> : null}
            <Link
              href={crumb.href}
              aria-current={crumb.active ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 whitespace-nowrap transition-colors",
                crumb.active
                  ? "bg-accent/10 font-semibold text-accent"
                  : "text-muted hover:bg-background/70 hover:text-primary",
              )}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              {crumb.label}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}
