"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { getDictionary, type Locale, locales } from "@/content/site";
import { persistLocalePreference } from "@/lib/locale-preference";
import { cn } from "@/lib/utils";

const languageNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
};

export function LanguageSwitcher({
  locale,
  className,
}: {
  locale: Locale;
  className?: string;
}) {
  const dict = getDictionary(locale);
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  function switchLocale(nextLocale: Locale) {
    if (nextLocale === locale) return;
    persistLocalePreference(nextLocale, "switcher");
    const blogPrefix = `/${locale}/blog`;
    if (pathname === blogPrefix || pathname.startsWith(`${blogPrefix}/`)) {
      const localizedPath = pathname.replace(
        blogPrefix,
        `/${nextLocale}/blog`,
      );
      startTransition(() => router.push(localizedPath));
      return;
    }
    // All other public and internal areas keep the existing language-neutral
    // URL and select the refreshed locale from the saved preference.
    startTransition(() => router.refresh());
  }

  return (
    <div
      className={cn("language-switch", className)}
      role="group"
      aria-label={dict.ui.languageSwitcher}
      data-locale={locale}
      data-pending={isPending || undefined}
    >
      <span className="language-switch-thumb" aria-hidden="true" />
      {locales.map((item) => (
        <button
          key={item}
          type="button"
          className="language-switch-option"
          data-active={locale === item || undefined}
          aria-pressed={locale === item}
          aria-label={languageNames[item]}
          title={languageNames[item]}
          disabled={isPending}
          onClick={() => switchLocale(item)}
        >
          {item.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
