"use client";

import { useEffect, useId, useRef } from "react";
import { ArrowRight, Sparkles, X } from "lucide-react";
import type { PublicEngagementCampaign } from "@/lib/engagement/types";
import type { EngagementAnswer } from "./EngagementQuestionFlow";
import { EngagementQuestionFlow } from "./EngagementQuestionFlow";

export type EngagementCardProps = {
  campaign: PublicEngagementCampaign;
  locale: "en" | "fr";
  variant?: "modal" | "directive";
  onDismiss: () => void;
  onCta?: () => void;
  onQuestionComplete?: (
    answers: EngagementAnswer[],
    cta?: { label: string; action: string; href?: string } | null,
  ) => void;
  preview?: boolean;
  busy?: boolean;
  /** Renders the dialog inside a preview frame instead of the viewport. */
  contained?: boolean;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

/**
 * One shared, brand-consistent engagement surface. The modal variant is a
 * proper accessible dialog; the directive variant is a compact non-modal card.
 * Dismissing never requires personal information.
 */
export function EngagementCard({
  campaign,
  locale,
  variant = "modal",
  onDismiss,
  onCta,
  onQuestionComplete,
  preview = false,
  busy = false,
  contained = false,
}: EngagementCardProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const isModal = variant === "modal";
  // Preview frames must not steal focus or trap keyboard navigation from the
  // admin page behind them.
  const manageDialog = isModal && !preview && !contained;
  const fr = locale === "fr";
  const hasFlow =
    Boolean(campaign.questionFlow) &&
    Boolean(onQuestionComplete) &&
    campaign.ctaAction === "START_QUESTION_FLOW";

  useEffect(() => {
    if (!manageDialog) return;
    previousFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialogRef.current?.focus();
    return () => {
      previousFocus.current?.focus?.();
    };
  }, [manageDialog]);

  useEffect(() => {
    if (!manageDialog) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onDismiss();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const nodes = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((node) => !node.hasAttribute("aria-hidden"));
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [manageDialog, onDismiss]);

  const eyebrow = fr ? "Assistant teChia" : "teChia Growth Assistant";
  const dismissLabel = fr ? "Fermer" : "Close";
  const ctaLabel =
    campaign.ctaLabel ?? (fr ? "Continuer" : "Continue");
  const privacyNote = fr
    ? "Aucune information personnelle n’est nécessaire pour fermer ce message."
    : "No personal information is needed to dismiss this.";

  const body = (
    <>
      <div
        className="h-1 w-full bg-gradient-to-r from-cyan-400 via-blue-500 to-fuchsia-500"
        aria-hidden="true"
      />
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10">
              <Sparkles className="h-4 w-4 text-accent" />
            </span>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
              {eyebrow}
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={dismissLabel}
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-border hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id={titleId}
          className="mt-4 text-balance text-xl font-semibold leading-snug text-primary sm:text-2xl"
        >
          {campaign.headline}
        </h2>
        {campaign.description ? (
          <p
            id={descriptionId}
            className="mt-2.5 text-sm leading-6 text-muted"
          >
            {campaign.description}
          </p>
        ) : null}

        <div className="mt-5">
          {hasFlow && campaign.questionFlow ? (
            <EngagementQuestionFlow
              key={`${campaign.id}:${campaign.questionFlow.steps.map((step) => step.id).join("-")}`}
              campaign={campaign}
              locale={locale}
              preview={preview}
              onComplete={onQuestionComplete!}
              onCancel={onDismiss}
            />
          ) : campaign.ctaAction !== "NONE" ? (
            <button
              type="button"
              onClick={onCta}
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-accent/90 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              {ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-[10px] leading-4 text-muted/70">{privacyNote}</p>
          <button
            type="button"
            onClick={onDismiss}
            className="flex-shrink-0 text-[11px] font-medium text-muted underline-offset-2 hover:text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {fr ? "Plus tard" : "Maybe later"}
          </button>
        </div>
      </div>
    </>
  );

  if (!isModal) {
    return (
      <aside
        role="complementary"
        aria-label={campaign.headline}
        className="engagement-surface pointer-events-auto w-full overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_24px_70px_-24px_rgba(8,20,36,0.55)]"
      >
        {body}
      </aside>
    );
  }

  return (
    <div
      className={[
        contained
          ? "absolute inset-0 z-10 flex items-end justify-center bg-slate-950/40 p-3 sm:items-center"
          : "fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/55 p-3 backdrop-blur-[2px] sm:items-center sm:p-4",
      ].join(" ")}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={campaign.description ? descriptionId : undefined}
        tabIndex={-1}
        className="engagement-surface max-h-full w-full max-w-md overflow-y-auto rounded-[1.4rem] border border-border bg-surface text-primary shadow-[0_30px_90px_-30px_rgba(8,20,36,0.65)] outline-none sm:max-h-[90dvh]"
      >
        {body}
      </div>
    </div>
  );
}
