"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, LayoutGrid, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export function TeamAdminNav({ locale }: { locale: string }) {
  const pathname = usePathname() || "";
  const items = [
    { href: `/${locale}/admin/team`, label: "Professionals", icon: BriefcaseBusiness, exact: true },
    { href: `/${locale}/admin/team/departments`, label: "Departments", icon: LayoutGrid, exact: false },
    { href: `/${locale}/admin/team/skills`, label: "Skills", icon: Wrench, exact: false },
  ];

  return (
    <nav aria-label="Team admin sections" className="admin-scroll flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? pathname === item.href || (pathname.startsWith(`${item.href}/`) && !pathname.startsWith(`${item.href}/departments`) && !pathname.startsWith(`${item.href}/skills`))
          : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 transition-colors",
              active
                ? "bg-accent/10 font-semibold text-accent"
                : "text-muted hover:bg-background/70 hover:text-primary",
            )}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
