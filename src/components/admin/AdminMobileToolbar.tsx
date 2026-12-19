"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, LayoutDashboard, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Floating mobile dock shared by every admin route. Keeps the workspace and
 * self-service profile one thumb-tap away without covering page actions.
 */
export function AdminMobileToolbar({ locale }: { locale: string }) {
  const pathname = usePathname();
  const [showScrollTop, setShowScrollTop] = useState(false);
  const base = `/${locale}/admin`;
  const isWorkspace = pathname === base;
  const isProfile = pathname === `${base}/profile`;

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 360);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const itemClass = (active: boolean) =>
    cn(
      "inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors",
      active
        ? "bg-gradient-to-r from-accent to-accent-2 text-[#001018] shadow-[0_8px_22px_-10px_rgba(34,211,238,0.8)]"
        : "text-muted hover:bg-background/80 hover:text-primary",
    );

  return (
    <nav
      aria-label="Admin quick navigation"
      className="admin-dock-in pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex justify-center px-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <div className="admin-glass pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-1 rounded-2xl border border-border/80 p-1.5 shadow-[0_18px_50px_-16px_rgba(8,20,36,0.65)]">
        <Link href={base} aria-current={isWorkspace ? "page" : undefined} className={itemClass(isWorkspace)}>
          <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
          Workspace
        </Link>
        <Link
          href={`${base}/profile`}
          aria-current={isProfile ? "page" : undefined}
          className={itemClass(isProfile)}
        >
          <UserRound className="size-4 shrink-0" aria-hidden="true" />
          Profile
        </Link>
        {showScrollTop ? (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Scroll to top"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-border/70 bg-background/80 text-muted transition hover:border-accent/40 hover:text-accent"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </nav>
  );
}
