"use client";

import { RefreshCw } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { slugifyTeamValue } from "@/lib/team/constants";
import { teamInputClass } from "./team-form-styles";

/**
 * Slug input with a one-click generator that reads the display-name field in
 * the same form. The server re-validates and normalizes the slug regardless.
 */
export function TeamSlugField({
  name = "slug",
  defaultValue = "",
  sourceField = "displayName",
  label = "Profile URL slug",
  hint = "Lowercase letters, numbers and single hyphens. Leave blank to generate from the display name.",
  disabled = false,
}: {
  name?: string;
  defaultValue?: string;
  sourceField?: string;
  label?: string;
  hint?: string;
  disabled?: boolean;
}) {
  const [value, setValue] = useState(defaultValue);

  function generate(event: MouseEvent<HTMLButtonElement>) {
    const root = event.currentTarget.closest("form");
    const source = root?.elements.namedItem(sourceField);
    const raw = source instanceof HTMLInputElement ? source.value : "";
    const next = slugifyTeamValue(raw);
    if (next) setValue(next);
  }

  return (
    <label className="grid gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
      {label}
      <div className="flex items-center gap-2">
        <input
          name={name}
          value={value}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
          placeholder="firstname-lastname"
          className={`${teamInputClass} font-mono text-xs normal-case tracking-normal`}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={generate}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-semibold text-muted transition hover:border-accent/50 hover:text-primary disabled:opacity-50"
        >
          <RefreshCw className="size-3.5" /> Generate
        </button>
      </div>
      <span className="text-xs font-medium normal-case tracking-normal text-muted">{hint}</span>
    </label>
  );
}
