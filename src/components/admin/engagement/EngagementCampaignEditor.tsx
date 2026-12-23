"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import type { Locale } from "@/content/site";
import {
  ENGAGEMENT_CAMPAIGN_STATUSES,
  ENGAGEMENT_CTA_ACTIONS,
  ENGAGEMENT_DEVICE_TARGETS,
  ENGAGEMENT_INTERACTION_TYPES,
  ENGAGEMENT_TRIGGER_TYPES,
  ENGAGEMENT_VISITOR_TARGETING,
  type EngagementQuestionFlow,
} from "@/lib/engagement/types";
import { campaignInputToPreview } from "@/lib/engagement/preview";
import type { EngagementCampaignInput } from "@/lib/engagement/validation";
import type { CampaignTemplate } from "@/lib/engagement/default-campaigns";
import { EngagementPreview } from "@/components/engagement/EngagementPreview";
import { saveEngagementCampaignAction } from "@/app/[locale]/admin/engagement/actions";

const blankCampaign: EngagementCampaignInput = {
  name: "",
  interactionType: "WELCOME",
  headline: { en: "", fr: "" },
  description: { en: "", fr: "" },
  triggerType: "DELAY",
  pageIncludePatterns: [],
  pageExcludePatterns: [],
  deviceTargeting: [],
  localeTargeting: [],
  visitorTargeting: "ALL",
  delaySeconds: 8,
  scrollThreshold: 0,
  minPagesViewed: 0,
  timeOnPageSeconds: 0,
  frequencyDays: 7,
  maxPerSession: 1,
  startAt: null,
  endAt: null,
  priority: 50,
  status: "DRAFT",
  ctaLabel: { en: "", fr: "" },
  ctaAction: "OPEN_CHAT",
  ctaHref: "",
  chatMode: "CONSULTANT",
  questionFlow: null,
};

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
      {children}
    </span>
  );
}

const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25";

function LocalizedInput({
  label,
  value,
  onChange,
  multiline = false,
  placeholder,
}: {
  label: string;
  value: { en: string; fr?: string };
  onChange: (next: { en: string; fr?: string }) => void;
  multiline?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-1">
      <FieldLabel>{label}</FieldLabel>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["en", "fr"] as const).map((lang) => {
          const shared = {
            value: value[lang] ?? "",
            onChange: (
              event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
            ) => onChange({ ...value, [lang]: event.target.value }),
            placeholder:
              lang === "en" ? placeholder : "Version française (optionnel)",
            className: inputClass,
          };
          return multiline ? (
            <textarea key={lang} rows={2} {...shared} aria-label={`${label} ${lang}`} />
          ) : (
            <input key={lang} type="text" {...shared} aria-label={`${label} ${lang}`} />
          );
        })}
      </div>
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max = 1000,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label className="grid gap-1">
      <FieldLabel>{label}</FieldLabel>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value) || 0)}
        className={inputClass}
      />
    </label>
  );
}

function newStepId() {
  return `s${Math.random().toString(36).slice(2, 8)}`;
}

/** ISO string -> local `datetime-local` value (no timezone drift on edit). */
function toLocalDateTimeInput(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function QuestionFlowBuilder({
  flow,
  onChange,
}: {
  flow: EngagementQuestionFlow | null;
  onChange: (next: EngagementQuestionFlow | null) => void;
}) {
  if (!flow) {
    return (
      <button
        type="button"
        onClick={() =>
          onChange({
            version: 1,
            startStepId: undefined,
            steps: [
              {
                id: newStepId(),
                question: { en: "", fr: "" },
                answerType: "SINGLE_CHOICE",
                options: [
                  { id: "o1", label: { en: "Option one", fr: "Option un" } },
                  { id: "o2", label: { en: "Option two", fr: "Option deux" } },
                ],
                required: true,
                allowFreeText: false,
                nextStepId: null,
              },
            ],
          })
        }
        className="inline-flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-xs font-semibold text-muted hover:border-accent hover:text-accent"
      >
        <Plus className="h-3.5 w-3.5" /> Add a question flow
      </button>
    );
  }

  const updateStep = (index: number, patch: Partial<EngagementQuestionFlow["steps"][number]>) => {
    const steps = flow.steps.map((step, i) => (i === index ? { ...step, ...patch } : step));
    onChange({ ...flow, steps });
  };

  const removeStep = (index: number) => {
    const removed = flow.steps[index];
    const steps = flow.steps
      .filter((_, i) => i !== index)
      .map((step) =>
        step.nextStepId === removed.id ? { ...step, nextStepId: null } : step,
      );
    onChange({ ...flow, steps, startStepId: flow.startStepId === removed.id ? undefined : flow.startStepId });
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= flow.steps.length) return;
    const steps = [...flow.steps];
    [steps[index], steps[target]] = [steps[target], steps[index]];
    onChange({ ...flow, steps });
  };

  return (
    <div className="grid gap-3">
      {flow.steps.map((step, index) => (
        <div key={step.id} className="rounded-xl border border-border bg-background/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-accent">
              Step {index + 1} · {step.id}
            </p>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => moveStep(index, -1)} aria-label="Move step up" className="rounded p-1 text-muted hover:text-primary">
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => moveStep(index, 1)} aria-label="Move step down" className="rounded p-1 text-muted hover:text-primary">
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => removeStep(index)} aria-label="Remove step" className="rounded p-1 text-muted hover:text-red-400">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-2 grid gap-2">
            <LocalizedInput
              label="Question"
              value={step.question}
              onChange={(question) => updateStep(index, { question })}
            />
            <LocalizedInput
              label="Description (optional)"
              value={step.description ?? { en: "", fr: "" }}
              onChange={(description) => updateStep(index, { description })}
            />
            <div className="grid gap-2 sm:grid-cols-3">
              <label className="grid gap-1">
                <FieldLabel>Answer type</FieldLabel>
                <select
                  value={step.answerType}
                  onChange={(event) =>
                    updateStep(index, {
                      answerType: event.target.value as typeof step.answerType,
                    })
                  }
                  className={inputClass}
                >
                  <option value="SINGLE_CHOICE">Single choice</option>
                  <option value="MULTI_CHOICE">Multiple choice</option>
                  <option value="SHORT_TEXT">Short text</option>
                </select>
              </label>
              <label className="grid gap-1">
                <FieldLabel>Next step</FieldLabel>
                <select
                  value={step.nextStepId ?? ""}
                  onChange={(event) =>
                    updateStep(index, { nextStepId: event.target.value || null })
                  }
                  className={inputClass}
                >
                  <option value="">End flow</option>
                  {flow.steps
                    .filter((candidate) => candidate.id !== step.id)
                    .map((candidate) => (
                      <option key={candidate.id} value={candidate.id}>
                        {candidate.id} · {candidate.question.en || "Untitled"}
                      </option>
                    ))}
                </select>
              </label>
              <div className="flex flex-col justify-end gap-1 text-[11px] text-muted">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={step.required ?? false}
                    onChange={(event) => updateStep(index, { required: event.target.checked })}
                  />
                  Required
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={step.allowFreeText ?? false}
                    onChange={(event) => updateStep(index, { allowFreeText: event.target.checked })}
                  />
                  Allow free text
                </label>
              </div>
            </div>

            {step.answerType !== "SHORT_TEXT" ? (
              <div className="grid gap-2">
                <FieldLabel>Options</FieldLabel>
                {(step.options ?? []).map((option, optionIndex) => (
                  <div key={option.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <input
                      type="text"
                      value={option.label.en}
                      placeholder="English label"
                      onChange={(event) => {
                        const options = [...(step.options ?? [])];
                        options[optionIndex] = {
                          ...option,
                          label: { ...option.label, en: event.target.value },
                        };
                        updateStep(index, { options });
                      }}
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={option.label.fr ?? ""}
                      placeholder="Libellé français"
                      onChange={(event) => {
                        const options = [...(step.options ?? [])];
                        options[optionIndex] = {
                          ...option,
                          label: { ...option.label, fr: event.target.value },
                        };
                        updateStep(index, { options });
                      }}
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateStep(index, {
                          options: (step.options ?? []).filter((item) => item.id !== option.id),
                        })
                      }
                      aria-label="Remove option"
                      className="rounded-lg border border-border px-2 text-muted hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateStep(index, {
                      options: [
                        ...(step.options ?? []),
                        {
                          id: `o${Math.random().toString(36).slice(2, 6)}`,
                          label: { en: "", fr: "" },
                        },
                      ],
                    })
                  }
                  className="w-fit text-[11px] font-semibold text-accent hover:underline"
                >
                  + Add option
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            onChange({
              ...flow,
              steps: [
                ...flow.steps,
                {
                  id: newStepId(),
                  question: { en: "", fr: "" },
                  answerType: "SINGLE_CHOICE",
                  options: [
                    { id: "o1", label: { en: "Yes", fr: "Oui" } },
                    { id: "o2", label: { en: "No", fr: "Non" } },
                  ],
                  required: false,
                  allowFreeText: false,
                  nextStepId: null,
                },
              ],
            })
          }
          className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-[11px] font-semibold text-muted hover:border-accent hover:text-accent"
        >
          <Plus className="h-3 w-3" /> Add step
        </button>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="text-[11px] font-semibold text-muted hover:text-red-400"
        >
          Remove flow
        </button>
      </div>
    </div>
  );
}

export function EngagementCampaignEditor({
  locale,
  campaignId,
  initial,
  templates,
}: {
  locale: Locale;
  campaignId?: string;
  initial: EngagementCampaignInput | null;
  templates: CampaignTemplate[];
}) {
  const router = useRouter();
  const [config, setConfig] = useState<EngagementCampaignInput>(
    initial ?? blankCampaign,
  );
  const [previewLocale, setPreviewLocale] = useState<"en" | "fr">(locale);
  const [previewVariant, setPreviewVariant] = useState<"modal" | "directive">("modal");
  const [state, action, pending] = useActionState(saveEngagementCampaignAction, null);

  useEffect(() => {
    if (state?.success && state.campaignId) {
      router.push(`/${locale}/admin/engagement/${state.campaignId}`);
    }
  }, [state, router, locale]);

  const set = <K extends keyof EngagementCampaignInput>(
    key: K,
    value: EngagementCampaignInput[K],
  ) => setConfig((prev) => ({ ...prev, [key]: value }));

  const preview = useMemo(
    () => campaignInputToPreview(config, previewLocale),
    [config, previewLocale],
  );

  const toggleArray = (
    key: "deviceTargeting" | "localeTargeting",
    value: string,
  ) => {
    const current = config[key] as string[];
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    setConfig((prev) => ({ ...prev, [key]: next }));
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <form action={action} className="grid gap-4">
        <input type="hidden" name="locale" value={locale} />
        {campaignId ? <input type="hidden" name="id" value={campaignId} /> : null}
        <input type="hidden" name="payload" value={JSON.stringify(config)} />

        {!campaignId && templates.length > 0 ? (
          <div className="rounded-2xl border border-border bg-surface/85 p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
              Start from a template
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {templates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => setConfig(template.config)}
                  className="rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold text-muted hover:border-accent hover:text-accent"
                >
                  {template.label[locale]}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="rounded-2xl border border-border bg-surface/85 p-4">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
            Basics
          </p>
          <div className="grid gap-3">
            <label className="grid gap-1">
              <FieldLabel>Internal campaign name</FieldLabel>
              <input
                type="text"
                value={config.name}
                onChange={(event) => set("name", event.target.value.slice(0, 120))}
                className={inputClass}
                placeholder="Homepage welcome"
              />
            </label>
            <div className="grid gap-2 sm:grid-cols-3">
              <label className="grid gap-1">
                <FieldLabel>Interaction type</FieldLabel>
                <select
                  value={config.interactionType}
                  onChange={(event) =>
                    set("interactionType", event.target.value as EngagementCampaignInput["interactionType"])
                  }
                  className={inputClass}
                >
                  {ENGAGEMENT_INTERACTION_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1">
                <FieldLabel>Status</FieldLabel>
                <select
                  value={config.status}
                  onChange={(event) =>
                    set("status", event.target.value as EngagementCampaignInput["status"])
                  }
                  className={inputClass}
                >
                  {ENGAGEMENT_CAMPAIGN_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <NumberField
                label="Priority (higher wins)"
                value={config.priority}
                onChange={(value) => set("priority", value)}
                max={1000}
              />
            </div>
            <LocalizedInput
              label="Public headline"
              value={config.headline}
              onChange={(headline) => set("headline", headline)}
              placeholder="Welcome to teChia"
            />
            <LocalizedInput
              label="Description"
              value={config.description ?? { en: "", fr: "" }}
              onChange={(description) => set("description", description)}
              multiline
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface/85 p-4">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
            Targeting & timing
          </p>
          <div className="grid gap-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1">
                <FieldLabel>Page include patterns</FieldLabel>
                <textarea
                  rows={3}
                  value={config.pageIncludePatterns.join("\n")}
                  onChange={(event) =>
                    set(
                      "pageIncludePatterns",
                      event.target.value
                        .split("\n")
                        .map((item) => item.trim())
                        .filter(Boolean),
                    )
                  }
                  placeholder={"/\n/services/*"}
                  className={inputClass}
                />
              </label>
              <label className="grid gap-1">
                <FieldLabel>Page exclude patterns</FieldLabel>
                <textarea
                  rows={3}
                  value={config.pageExcludePatterns.join("\n")}
                  onChange={(event) =>
                    set(
                      "pageExcludePatterns",
                      event.target.value
                        .split("\n")
                        .map((item) => item.trim())
                        .filter(Boolean),
                    )
                  }
                  placeholder={"/checkout\n/admin"}
                  className={inputClass}
                />
              </label>
            </div>
            <p className="text-[10px] text-muted/80">
              Use <code>/services/*</code> for a section or <code>/services</code> for the whole
              prefix. Empty include = every public page. Exclusions always win.
            </p>

            <div className="flex flex-wrap gap-4 text-[11px] text-muted">
              <div>
                <FieldLabel>Devices</FieldLabel>
                <div className="mt-1 flex flex-wrap gap-2">
                  {ENGAGEMENT_DEVICE_TARGETS.map((device) => (
                    <label key={device} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={config.deviceTargeting.includes(device)}
                        onChange={() => toggleArray("deviceTargeting", device)}
                      />
                      {device}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <FieldLabel>Languages</FieldLabel>
                <div className="mt-1 flex flex-wrap gap-2">
                  {(["en", "fr"] as const).map((lang) => (
                    <label key={lang} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={config.localeTargeting.includes(lang)}
                        onChange={() => toggleArray("localeTargeting", lang)}
                      />
                      {lang.toUpperCase()}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <FieldLabel>Audience</FieldLabel>
                <div className="mt-1 flex flex-wrap gap-2">
                  {ENGAGEMENT_VISITOR_TARGETING.map((target) => (
                    <label key={target} className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="visitorTargeting"
                        checked={config.visitorTargeting === target}
                        onChange={() => set("visitorTargeting", target)}
                      />
                      {target}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <p className="text-[10px] text-muted/80">
              Leave devices/languages empty to target everyone.
            </p>

            <div className="grid gap-2 sm:grid-cols-3">
              <label className="grid gap-1">
                <FieldLabel>Trigger</FieldLabel>
                <select
                  value={config.triggerType}
                  onChange={(event) =>
                    set("triggerType", event.target.value as EngagementCampaignInput["triggerType"])
                  }
                  className={inputClass}
                >
                  {ENGAGEMENT_TRIGGER_TYPES.map((trigger) => (
                    <option key={trigger} value={trigger}>
                      {trigger.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <NumberField label="Delay (s)" value={config.delaySeconds} onChange={(value) => set("delaySeconds", value)} max={600} />
              <NumberField label="Frequency (days)" value={config.frequencyDays} onChange={(value) => set("frequencyDays", value)} max={365} />
              <NumberField label="Scroll %" value={config.scrollThreshold} onChange={(value) => set("scrollThreshold", value)} max={100} />
              <NumberField label="Min pages viewed" value={config.minPagesViewed} onChange={(value) => set("minPagesViewed", value)} />
              <NumberField label="Time on page (s)" value={config.timeOnPageSeconds} onChange={(value) => set("timeOnPageSeconds", value)} max={3600} />
              <NumberField label="Max per session" value={config.maxPerSession} onChange={(value) => set("maxPerSession", value)} max={20} />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1">
                <FieldLabel>Start date (optional)</FieldLabel>
                <input
                  type="datetime-local"
                  value={toLocalDateTimeInput(config.startAt)}
                  onChange={(event) =>
                    set("startAt", event.target.value ? new Date(event.target.value).toISOString() : null)
                  }
                  className={inputClass}
                />
              </label>
              <label className="grid gap-1">
                <FieldLabel>End date (optional)</FieldLabel>
                <input
                  type="datetime-local"
                  value={toLocalDateTimeInput(config.endAt)}
                  onChange={(event) =>
                    set("endAt", event.target.value ? new Date(event.target.value).toISOString() : null)
                  }
                  className={inputClass}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface/85 p-4">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
            Call to action & conversation
          </p>
          <div className="grid gap-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1">
                <FieldLabel>CTA action</FieldLabel>
                <select
                  value={config.ctaAction}
                  onChange={(event) =>
                    set("ctaAction", event.target.value as EngagementCampaignInput["ctaAction"])
                  }
                  className={inputClass}
                >
                  {ENGAGEMENT_CTA_ACTIONS.map((cta) => (
                    <option key={cta} value={cta}>
                      {cta.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1">
                <FieldLabel>Chat mode</FieldLabel>
                <select
                  value={config.chatMode ?? ""}
                  onChange={(event) => set("chatMode", event.target.value as EngagementCampaignInput["chatMode"])}
                  className={inputClass}
                >
                  <option value="">Default (consultant)</option>
                  {[
                    "CONSULTANT",
                    "WELCOME",
                    "EXIT_INTENT",
                    "PAGE_ASSIST",
                    "SERVICE_DISCOVERY",
                    "LEAD_QUALIFICATION",
                    "ACADEMY",
                  ].map((mode) => (
                    <option key={mode} value={mode}>
                      {mode.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <LocalizedInput
              label="CTA label"
              value={config.ctaLabel ?? { en: "", fr: "" }}
              onChange={(ctaLabel) => set("ctaLabel", ctaLabel)}
            />
            <label className="grid gap-1">
              <FieldLabel>CTA destination (for NAVIGATE)</FieldLabel>
              <input
                type="text"
                value={config.ctaHref ?? ""}
                onChange={(event) => set("ctaHref", event.target.value.slice(0, 300))}
                placeholder="/contact"
                className={inputClass}
              />
            </label>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface/85 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
              Question flow (optional)
            </p>
            <span className="text-[10px] text-muted">Deterministic · no AI per answer</span>
          </div>
          <QuestionFlowBuilder
            flow={(config.questionFlow as unknown as EngagementQuestionFlow) ?? null}
            onChange={(flow) =>
              set(
                "questionFlow",
                (flow as unknown as EngagementCampaignInput["questionFlow"]) ?? undefined,
              )
            }
          />
        </div>

        {state?.success === false ? (
          <p className="rounded-xl bg-red-500/10 p-3 text-xs text-red-400" role="alert">
            {state.error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:bg-accent/90 disabled:opacity-50"
          >
            {pending ? "Saving…" : campaignId ? "Save campaign" : "Create campaign"}
          </button>
          <a
            href={`/${locale}/admin/engagement`}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-muted hover:text-primary"
          >
            Back to list
          </a>
          {campaignId ? (
            <a
              href={`/${locale}/admin/engagement/${campaignId}/preview`}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-muted hover:text-primary"
            >
              Open full preview
            </a>
          ) : null}
        </div>
      </form>

      <div className="xl:sticky xl:top-4 xl:self-start">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Preview
          </span>
          <div className="flex rounded-lg border border-border p-0.5">
            {(["en", "fr"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setPreviewLocale(lang)}
                className={`rounded px-2 py-1 text-[10px] font-bold uppercase ${
                  previewLocale === lang ? "bg-accent text-white" : "text-muted"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
          <div className="flex rounded-lg border border-border p-0.5">
            {(["modal", "directive"] as const).map((variant) => (
              <button
                key={variant}
                type="button"
                onClick={() => setPreviewVariant(variant)}
                className={`rounded px-2 py-1 text-[10px] font-bold uppercase ${
                  previewVariant === variant ? "bg-accent text-white" : "text-muted"
                }`}
              >
                {variant}
              </button>
            ))}
          </div>
        </div>
        <EngagementPreview
          campaign={preview}
          locale={previewLocale}
          variant={previewVariant}
        />
        <p className="mt-2 text-[10px] leading-4 text-muted/70">
          Preview only: no impression, response or lead is recorded.
        </p>
      </div>
    </div>
  );
}
