"use client";

import { useState } from "react";
import type { PublicEngagementCampaign } from "@/lib/engagement/types";
import { EngagementCard } from "./EngagementCard";

/**
 * Renders an engagement surface inside an admin preview frame. Nothing is
 * tracked, no lead is created and no AI request is made.
 */
export function EngagementPreview({
  campaign,
  locale,
  variant = "modal",
  height = "h-[520px]",
}: {
  campaign: PublicEngagementCampaign;
  locale: "en" | "fr";
  variant?: "modal" | "directive";
  height?: string;
}) {
  const [flowSummary, setFlowSummary] = useState<string | null>(null);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-border bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.12),transparent_42%),radial-gradient(circle_at_bottom_right,rgba(217,70,239,0.1),transparent_38%)] ${height}`}
    >
      <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-border bg-background/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
        {locale === "fr" ? "Aperçu" : "Preview"} ·{" "}
        {variant === "modal" ? "Dialog" : "Directive"}
      </div>

      {variant === "directive" ? (
        <div className="absolute inset-x-3 bottom-3 sm:left-4 sm:right-auto sm:w-[350px]">
          <EngagementCard
            campaign={campaign}
            locale={locale}
            variant="directive"
            preview
            onDismiss={() => {}}
            onCta={() => {}}
            onQuestionComplete={(answers) =>
              setFlowSummary(
                `${answers.length} ${locale === "fr" ? "réponse(s) — aperçu non enregistré" : "answer(s) — preview not saved"}`,
              )
            }
          />
        </div>
      ) : (
        <EngagementCard
          campaign={campaign}
          locale={locale}
          variant="modal"
          contained
          preview
          onDismiss={() => {}}
          onCta={() => {}}
          onQuestionComplete={(answers) =>
            setFlowSummary(
              `${answers.length} ${locale === "fr" ? "réponse(s) — aperçu non enregistré" : "answer(s) — preview not saved"}`,
            )
          }
        />
      )}

      {flowSummary ? (
        <p className="absolute bottom-2 left-3 right-3 rounded-lg bg-background/90 px-3 py-1.5 text-center text-[10px] text-muted">
          {flowSummary}
        </p>
      ) : null}
    </div>
  );
}
