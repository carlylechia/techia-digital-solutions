"use client";

import { useEffect, useState, useTransition } from "react";
import { cn } from "@/lib/utils";

type Locale = "en" | "fr";

const languageNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
};

export function LanguageToggle({
  className,
  tone = "default",
}: {
  className?: string;
  tone?: "default" | "inverted";
}) {
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof window === "undefined") return "en";
    const stored = window.localStorage.getItem("techia-interface-locale");
    return stored === "fr" ? "fr" : "en";
  });
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function handleChange(nextLocale: Locale) {
    if (nextLocale === locale) return;
    startTransition(() => {
      setLocale(nextLocale);
      document.documentElement.lang = nextLocale;
      window.localStorage.setItem("techia-interface-locale", nextLocale);
      document.cookie = `techia-interface-locale=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    });
  }

  return (
    <div
      className={cn(
        "language-switch",
        tone === "inverted" && "language-switch--inverted",
        className,
      )}
      role="group"
      aria-label="Language selector"
      data-locale={locale}
      data-pending={isPending || undefined}
    >
      <span className="language-switch-thumb" aria-hidden="true" />
      {(["en", "fr"] as const).map((item) => (
        <button
          key={item}
          type="button"
          className="language-switch-option"
          data-active={locale === item || undefined}
          aria-pressed={locale === item}
          aria-label={`Switch interface language to ${languageNames[item]}`}
          title={languageNames[item]}
          disabled={isPending}
          onClick={() => handleChange(item)}
        >
          {item.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
