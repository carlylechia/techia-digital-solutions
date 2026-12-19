"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Slim top progress bar shown whenever the admin route (path or section query)
 * changes. Complements the in-shell navigation indicator for links that live
 * outside the command center (subpages, profile, editorial studio).
 */
export function AdminRouteProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;
  const firstRender = useRef(true);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setActive(true);
    const timer = window.setTimeout(() => setActive(false), 720);
    return () => window.clearTimeout(timer);
  }, [routeKey]);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      role="presentation"
      className="pointer-events-none fixed inset-x-0 top-0 z-[95] h-0.5 overflow-hidden bg-accent/10"
    >
      <div className="admin-progress-bar h-full w-1/3 rounded-full bg-gradient-to-r from-accent via-accent-2 to-emerald-400 shadow-[0_0_12px_rgba(34,211,238,0.7)]" />
    </div>
  );
}
