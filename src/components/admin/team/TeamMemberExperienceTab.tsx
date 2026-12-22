import { BriefcaseBusiness, Plus, Trash2 } from "lucide-react";
import { TeamActionForm } from "./TeamActionForm";
import {
  teamCheckboxClass,
  teamHintClass,
  teamInputClass,
  teamLabelClass,
  teamSectionClass,
  teamTextareaClass,
} from "./team-form-styles";
import {
  createTeamExperienceAction,
  deleteTeamExperienceAction,
  updateTeamExperienceAction,
} from "@/app/[locale]/admin/team/actions";

export type TeamExperienceRow = {
  id: string;
  organization: string;
  positionEn: string;
  positionFr: string | null;
  descriptionEn: string | null;
  descriptionFr: string | null;
  location: string | null;
  startDate: Date;
  endDate: Date | null;
  isCurrent: boolean;
  sortOrder: number;
};

function dateInput(value: Date | null | undefined) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function formatMonth(value: Date | null | undefined) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(date);
}

function ExperienceFields({
  item,
}: {
  item?: TeamExperienceRow;
}) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={teamLabelClass}>
          Organization *
          <input name="organization" required maxLength={160} defaultValue={item?.organization || ""} className={teamInputClass} />
        </label>
        <label className={teamLabelClass}>
          Position (English) *
          <input name="positionEn" required maxLength={160} defaultValue={item?.positionEn || ""} className={teamInputClass} />
        </label>
        <label className={teamLabelClass}>
          Position (French)
          <input name="positionFr" maxLength={160} defaultValue={item?.positionFr || ""} className={teamInputClass} />
        </label>
        <label className={teamLabelClass}>
          Location
          <input name="location" maxLength={120} defaultValue={item?.location || ""} className={teamInputClass} />
        </label>
        <label className={teamLabelClass}>
          Start date *
          <input name="startDate" type="date" required defaultValue={dateInput(item?.startDate)} className={teamInputClass} />
        </label>
        <label className={teamLabelClass}>
          End date
          <input name="endDate" type="date" defaultValue={dateInput(item?.endDate)} className={teamInputClass} />
          <span className={teamHintClass}>Leave blank when this is the current role.</span>
        </label>
        <label className={`${teamLabelClass} sm:col-span-2`}>
          Description (English)
          <textarea name="descriptionEn" maxLength={4000} defaultValue={item?.descriptionEn || ""} className={teamTextareaClass} />
        </label>
        <label className={`${teamLabelClass} sm:col-span-2`}>
          Description (French)
          <textarea name="descriptionFr" maxLength={4000} defaultValue={item?.descriptionFr || ""} className={teamTextareaClass} />
        </label>
        <label className={teamLabelClass}>
          Sort order
          <input name="sortOrder" type="number" min={0} max={9999} defaultValue={item?.sortOrder ?? 0} className={teamInputClass} />
        </label>
        <label className="flex items-end gap-2 pb-2 text-sm font-medium text-primary">
          <input type="checkbox" name="isCurrent" defaultChecked={item?.isCurrent ?? false} className={teamCheckboxClass} />
          Current role
        </label>
      </div>
    </>
  );
}

export function TeamMemberExperienceTab({
  locale,
  memberId,
  experiences,
  canManage,
}: {
  locale: string;
  memberId: string;
  experiences: TeamExperienceRow[];
  canManage: boolean;
}) {
  return (
    <div className="grid gap-4">
      <div className="rounded-2xl border border-border/70 bg-surface/40 p-4">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent">
          <BriefcaseBusiness className="size-3.5" /> Professional experience
        </p>
        <p className="mt-1 text-sm leading-6 text-muted">
          Entries appear as a career timeline on the public profile. French fields fall back to English when empty.
        </p>
      </div>

      {experiences.length ? (
        <div className="grid gap-3">
          {experiences.map((item) => (
            <div key={item.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-primary">{item.positionEn}</p>
                  <p className="mt-0.5 text-sm text-muted">
                    {item.organization}
                    {item.location ? ` · ${item.location}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {formatMonth(item.startDate)} — {item.isCurrent ? "Present" : formatMonth(item.endDate) || "—"}
                  </p>
                </div>
                <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] text-muted">
                  Order {item.sortOrder}
                </span>
              </div>

              {canManage ? (
                <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-start">
                  <details className="rounded-xl border border-border bg-surface/50 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-primary">Edit entry</summary>
                    <div className="mt-3">
                      <TeamActionForm action={updateTeamExperienceAction} submitLabel="Save experience" compact>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="teamMemberId" value={memberId} />
                        <input type="hidden" name="id" value={item.id} />
                        <ExperienceFields item={item} />
                      </TeamActionForm>
                    </div>
                  </details>
                  <details className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3">
                    <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-rose-300">
                      <Trash2 className="size-3.5" /> Remove
                    </summary>
                    <div className="mt-3">
                      <TeamActionForm action={deleteTeamExperienceAction} submitLabel="Remove entry" compact danger>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="teamMemberId" value={memberId} />
                        <input type="hidden" name="id" value={item.id} />
                      </TeamActionForm>
                    </div>
                  </details>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted">
          <BriefcaseBusiness className="mx-auto size-6 text-muted" aria-hidden="true" />
          <p className="mt-2 font-semibold text-primary">No experience entries yet.</p>
        </div>
      )}

      {canManage ? (
        <div className={teamSectionClass}>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent">
            <Plus className="size-3.5" /> Add experience
          </p>
          <div className="mt-4">
            <TeamActionForm action={createTeamExperienceAction} submitLabel="Add experience entry" compact>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="teamMemberId" value={memberId} />
              <ExperienceFields />
            </TeamActionForm>
          </div>
        </div>
      ) : null}
    </div>
  );
}
