"use client";

import { useState } from "react";
import type { PublicEngagementCampaign } from "@/lib/engagement/types";
import { EngagementPreview } from "@/components/engagement/EngagementPreview";

/**
 * Admin preview studio: desktop/mobile frames, EN/FR and dialog/directive
 * variants. It never records analytics or creates leads.
 */
export function EngagementPreviewStudio({
  campaignEn,
  campaignFr,
}: {
  campaignEn: PublicEngagementCampaign;
  campaignFr: PublicEngagementCampaign;
}) {
  const [locale, setLocale] = useState<"en" | "fr">("en");
  const [variant, setVariant] = useState<"modal" | "directive">("modal");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");

  const campaign = locale === "fr" ? campaignFr : campaignEn;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3 text-[11px]">
        <div className="flex rounded-lg border border-border p-0.5">
          {(["en", "fr"] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLocale(lang)}
              className={`rounded px-2.5 py-1 text-[10px] font-bold uppercase ${
                locale === lang ? "bg-accent text-white" : "text-muted"
              }`}
            >
              {lang === "en" ? "English" : "Français"}
            </button>
          ))}
        </div>
        <div className="flex rounded-lg border border-border p-0.5">
          {(["modal", "directive"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setVariant(item)}
              className={`rounded px-2.5 py-1 text-[10px] font-bold uppercase ${
                variant === item ? "bg-accent text-white" : "text-muted"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="flex rounded-lg border border-border p-0.5">
          {(["desktop", "mobile"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setDevice(item)}
              className={`rounded px-2.5 py-1 text-[10px] font-bold uppercase ${
                device === item ? "bg-accent text-white" : "text-muted"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-background/40 p-3 sm:p-5">
        <div
          className={`mx-auto transition-[max-width] duration-200 ${
            device === "mobile" ? "max-w-[390px]" : "max-w-3xl"
          }`}
        >
          <EngagementPreview
            campaign={campaign}
            locale={locale}
            variant={variant}
            height={device === "mobile" ? "h-[540px]" : "h-[480px]"}
          />
        </div>
      </div>

      <p className="text-[11px] leading-5 text-muted">
        Preview mode never creates a visitor event, a question response or a
        lead. Trigger timing, targeting and frequency are configured in the
        editor and explained in the engagement guide.
      </p>
    </div>
  );
}
