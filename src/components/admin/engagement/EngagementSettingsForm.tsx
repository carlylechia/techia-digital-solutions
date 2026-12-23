"use client";

import { useActionState } from "react";
import type { Locale } from "@/content/site";
import type { EngagementSettingsSnapshot } from "@/lib/engagement/types";
import { updateEngagementSettingsAction } from "@/app/[locale]/admin/engagement/actions";

const FLAGS: Array<{
  key: keyof EngagementSettingsSnapshot;
  label: string;
  description: string;
}> = [
  {
    key: "growthAgentEnabled",
    label: "AI Growth Agent",
    description: "The floating assistant and /ai-consultant remain available.",
  },
  {
    key: "welcomeEnabled",
    label: "Welcome engagement",
    description: "Allow WELCOME campaigns to appear.",
  },
  {
    key: "exitIntentEnabled",
    label: "Exit-intent engagement",
    description: "Allow EXIT_INTENT campaigns on leave intent.",
  },
  {
    key: "contextualPromptsEnabled",
    label: "Contextual prompts",
    description: "Allow page-aware CONTEXTUAL_PROMPT campaigns.",
  },
  {
    key: "activeDirectivesEnabled",
    label: "Active directives",
    description: "Allow compact, non-modal ACTIVE_DIRECTIVE callouts.",
  },
];

export function EngagementSettingsForm({
  settings,
  locale,
  canManage,
}: {
  settings: EngagementSettingsSnapshot;
  locale: Locale;
  canManage: boolean;
}) {
  const [state, action, pending] = useActionState(
    updateEngagementSettingsAction,
    null,
  );

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="locale" value={locale} />
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {FLAGS.map((flag) => (
          <label
            key={flag.key}
            className="flex items-start gap-2 rounded-xl border border-border bg-background/50 p-3 text-[11px] leading-4 text-muted"
          >
            <input
              type="checkbox"
              name={flag.key}
              defaultChecked={settings[flag.key]}
              disabled={!canManage}
              className="mt-0.5"
            />
            <span>
              <span className="block text-[12px] font-semibold text-primary">
                {flag.label}
              </span>
              {flag.description}
            </span>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={!canManage || pending}
          className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save feature flags"}
        </button>
        {!canManage ? (
          <span className="text-[11px] text-muted">
            You need engagement.manage to change these settings.
          </span>
        ) : null}
        {state?.success ? (
          <span className="text-[11px] text-green-500">Settings saved.</span>
        ) : null}
        {state?.success === false ? (
          <span className="text-[11px] text-red-400" role="alert">
            {state.error}
          </span>
        ) : null}
      </div>
    </form>
  );
}
