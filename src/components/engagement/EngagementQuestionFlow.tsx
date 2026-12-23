"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import type { PublicEngagementCampaign } from "@/lib/engagement/types";

export type EngagementAnswer = {
  stepId: string;
  question?: string;
  answer: string | string[];
};

type FlowCta = { label: string; action: string; href?: string } | null;

type Props = {
  campaign: PublicEngagementCampaign;
  locale: "en" | "fr";
  preview?: boolean;
  onComplete: (answers: EngagementAnswer[], cta?: FlowCta) => void;
  onCancel?: () => void;
};

function localize(copy: { en: string; fr?: string } | undefined, locale: "en" | "fr") {
  if (!copy) return "";
  return locale === "fr" ? copy.fr || copy.en : copy.en;
}

/**
 * Deterministic question flow. Every answer is handled locally; the AI is only
 * engaged after the visitor chooses to continue in chat.
 */
export function EngagementQuestionFlow({
  campaign,
  locale,
  preview = false,
  onComplete,
}: Props) {
  const flow = campaign.questionFlow;
  const steps = useMemo(() => flow?.steps ?? [], [flow]);
  const [currentId, setCurrentId] = useState<string | null>(
    flow?.startStepId ?? steps[0]?.id ?? null,
  );
  const [answers, setAnswers] = useState<EngagementAnswer[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [freeText, setFreeText] = useState("");
  const [error, setError] = useState("");

  const step = steps.find((item) => item.id === currentId) ?? steps[0];
  if (!step) return null;

  const stepIndex = steps.findIndex((item) => item.id === step.id);
  const isLast = !step.nextStepId && stepIndex >= steps.length - 1;
  const fr = locale === "fr";
  const progress = Math.round(((stepIndex + 1) / steps.length) * 100);

  const value =
    step.answerType === "MULTI_CHOICE"
      ? selected
      : step.answerType === "SHORT_TEXT"
        ? freeText.trim()
        : (selected[0] ?? "");

  const hasValue = Array.isArray(value) ? value.length > 0 : value.length > 0;

  function resetInputs() {
    setSelected([]);
    setFreeText("");
    setError("");
  }

  function handleContinue() {
    if (step.required && !hasValue) {
      setError(fr ? "Choisissez une réponse." : "Choose an answer to continue.");
      return;
    }

    const answerValue =
      step.answerType === "MULTI_CHOICE"
        ? selected
        : step.answerType === "SHORT_TEXT"
          ? freeText.trim()
          : selected[0] ?? "";

    const nextAnswers = [
      ...answers.filter((item) => item.stepId !== step.id),
      {
        stepId: step.id,
        question: localize(step.question, locale).slice(0, 300),
        answer: answerValue,
      },
    ];
    setAnswers(nextAnswers);

    const nextStep = step.nextStepId
      ? steps.find((item) => item.id === step.nextStepId)
      : steps[stepIndex + 1];

    if (nextStep) {
      setCurrentId(nextStep.id);
      resetInputs();
      return;
    }

    const cta: FlowCta = step.cta
      ? {
          label: localize(step.cta.label, locale),
          action: step.cta.action,
          href: step.cta.href,
        }
      : campaign.ctaLabel
        ? {
            label: campaign.ctaLabel,
            action: campaign.ctaAction,
            href: campaign.ctaHref ?? undefined,
          }
        : null;
    onComplete(nextAnswers, cta);
  }

  function handleSkip() {
    const nextStep = step.nextStepId
      ? steps.find((item) => item.id === step.nextStepId)
      : steps[stepIndex + 1];
    if (nextStep) {
      setCurrentId(nextStep.id);
      resetInputs();
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-2" aria-hidden="true">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-[10px] font-semibold text-muted">
          {stepIndex + 1}/{steps.length}
        </span>
      </div>

      <p className="text-sm font-semibold leading-6 text-primary">
        {localize(step.question, locale)}
      </p>
      {step.description ? (
        <p className="mt-1 text-[12px] leading-5 text-muted">
          {localize(step.description, locale)}
        </p>
      ) : null}

      <div className="mt-3">
        {step.answerType === "SHORT_TEXT" ? (
          <input
            type="text"
            value={freeText}
            onChange={(event) => setFreeText(event.target.value.slice(0, 500))}
            placeholder={
              step.required
                ? fr
                  ? "Votre réponse"
                  : "Your answer"
                : fr
                  ? "Votre réponse (facultatif)"
                  : "Your answer (optional)"
            }
            maxLength={500}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
            aria-label={localize(step.question, locale)}
          />
        ) : (
          <div
            role={step.answerType === "MULTI_CHOICE" ? "group" : "radiogroup"}
            aria-label={localize(step.question, locale)}
            className="grid gap-2"
          >
            {(step.options ?? []).map((option) => {
              const active = selected.includes(option.id);
              const toggle = () => {
                setError("");
                if (step.answerType === "MULTI_CHOICE") {
                  setSelected((prev) =>
                    prev.includes(option.id)
                      ? prev.filter((id) => id !== option.id)
                      : [...prev, option.id],
                  );
                } else {
                  setSelected([option.id]);
                }
              };
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={toggle}
                  aria-pressed={active}
                  className={[
                    "flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-[13px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    active
                      ? "border-accent bg-accent/10 text-primary"
                      : "border-border bg-background/60 text-muted hover:border-accent/50 hover:text-primary",
                  ].join(" ")}
                >
                  <span>{localize(option.label, locale)}</span>
                  <span
                    className={[
                      "flex h-4 w-4 flex-shrink-0 items-center justify-center border",
                      step.answerType === "MULTI_CHOICE" ? "rounded" : "rounded-full",
                      active ? "border-accent bg-accent text-white" : "border-border",
                    ].join(" ")}
                    aria-hidden="true"
                  >
                    {active ? <Check className="h-3 w-3" /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {step.allowFreeText && step.answerType !== "SHORT_TEXT" ? (
          <input
            type="text"
            value={freeText}
            onChange={(event) => setFreeText(event.target.value.slice(0, 500))}
            placeholder={fr ? "Précisez (facultatif)" : "Add details (optional)"}
            maxLength={500}
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-[12px] text-primary placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
            aria-label={fr ? "Précisions" : "Additional details"}
          />
        ) : null}
      </div>

      {error ? (
        <p className="mt-2 text-[11px] text-red-400" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={handleContinue}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-accent/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          {isLast
            ? step.cta
              ? localize(step.cta.label, locale)
              : campaign.ctaLabel ?? (fr ? "Continuer" : "Continue")
            : fr
              ? "Continuer"
              : "Continue"}
          <ArrowRight className="h-4 w-4" />
        </button>
        {!step.required && !isLast ? (
          <button
            type="button"
            onClick={handleSkip}
            className="rounded-xl px-3 py-2.5 text-[12px] font-medium text-muted hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {fr ? "Passer" : "Skip"}
          </button>
        ) : null}
      </div>
      {preview ? (
        <p className="mt-2 text-[10px] text-muted/70">
          {fr ? "Aperçu : aucune donnée n’est enregistrée." : "Preview: nothing is recorded."}
        </p>
      ) : null}
    </div>
  );
}
