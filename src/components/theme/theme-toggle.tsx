"use client";

import { MoonStar, SunMedium } from "lucide-react";
import { useEffect, useState } from "react";
import { getDictionary, type Locale } from "@/content/site";
import { cn } from "@/lib/utils";
import { useTheme } from "./theme-provider";

export function ThemeToggle({
  locale,
  label,
  className,
}: {
  locale?: Locale;
  label?: string;
  className?: string;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const fallbackLabel = locale
    ? getDictionary(locale).ui.toggleTheme
    : "Toggle theme";
  const ariaLabel = label || fallbackLabel;
  const isDark = resolvedTheme !== "light";

  useEffect(() => {
    // Keep the server and first client render identical; the switch becomes
    // interactive once the stored theme has been read on the client.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={cn("theme-switch", className)}
        data-theme="dark"
        aria-hidden="true"
      >
        <span className="theme-switch-thumb" />
        <span className="theme-switch-option">
          <SunMedium className="size-3.5" aria-hidden="true" />
        </span>
        <span className="theme-switch-option">
          <MoonStar className="size-3.5" aria-hidden="true" />
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      className={cn("theme-switch", className)}
      data-theme={isDark ? "dark" : "light"}
      aria-label={ariaLabel}
      aria-pressed={isDark}
      title={ariaLabel}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      <span className="theme-switch-thumb" aria-hidden="true" />
      <span
        className="theme-switch-option"
        data-active={!isDark || undefined}
        aria-hidden="true"
      >
        <SunMedium className="size-3.5" />
      </span>
      <span
        className="theme-switch-option"
        data-active={isDark || undefined}
        aria-hidden="true"
      >
        <MoonStar className="size-3.5" />
      </span>
    </button>
  );
}
