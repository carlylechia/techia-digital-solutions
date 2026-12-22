"use client";

import type { ReactNode } from "react";
import { useActionState } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TeamActionState } from "@/lib/team/types";

/**
 * Client form shell for the team admin server-action forms. Gives saving real
 * feedback: immediate pending state, a success/error banner and a remount on
 * success so uncontrolled inputs refresh from the newly saved server values.
 * Failures never remount, so the admin's edits survive for correction.
 */
export function TeamActionForm({
  action,
  children,
  submitLabel,
  pendingLabel = "Saving…",
  helper,
  className,
  compact = false,
  submitDisabled = false,
  danger = false,
}: {
  action: (state: TeamActionState, formData: FormData) => Promise<TeamActionState>;
  children: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  helper?: string;
  className?: string;
  compact?: boolean;
  submitDisabled?: boolean;
  danger?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form
      action={formAction}
      className={cn(
        "grid gap-4",
        !compact && "elevated-panel border-t border-border p-5 sm:p-6",
        className,
      )}
    >
      <div key={state?.ok ? `saved-${state.ts}` : "editing"} className="grid gap-4">
        {children}
      </div>

      <div className="grid gap-2.5" aria-live="polite">
        {state ? (
          <div
            role="status"
            className={cn(
              "flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium",
              state.ok
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/25 bg-red-500/10 text-red-300",
            )}
          >
            {state.ok ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
            )}
            <span>{state.message}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={pending || submitDisabled}
            className={cn(
              danger
                ? "inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-5 py-2.5 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                : "btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 transition",
              pending && "cursor-not-allowed opacity-75",
              !danger && submitDisabled && "cursor-not-allowed opacity-50",
            )}
          >
            {pending ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {pending ? pendingLabel : submitLabel}
          </button>
          {helper ? <p className="text-xs text-muted">{helper}</p> : null}
        </div>
      </div>
    </form>
  );
}
