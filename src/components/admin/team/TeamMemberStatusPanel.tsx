import { Archive, BadgeCheck, RotateCcw, Trash2, TriangleAlert } from "lucide-react";
import { TeamActionForm } from "./TeamActionForm";
import { teamInputClass, teamLabelClass } from "./team-form-styles";
import { getTeamPublishReadiness } from "@/lib/team/authorization";
import { TEAM_PUBLICATION_LABELS, type TeamPublicationStatusValue } from "@/lib/team/constants";
import {
  archiveTeamMemberAction,
  deleteTeamMemberAction,
  publishTeamMemberAction,
  restoreTeamMemberAction,
  unpublishTeamMemberAction,
} from "@/app/[locale]/admin/team/actions";

export type TeamStatusMember = {
  id: string;
  slug: string;
  displayName: string;
  firstName: string;
  lastName: string;
  professionalTitleEn: string;
  shortBioEn: string;
  status: string;
  isPublished: boolean;
  archivedAt: Date | null;
  publishedAt: Date | null;
};

function statusTone(status: string) {
  if (status === "PUBLISHED") return "border-emerald-500/25 bg-emerald-500/10 text-emerald-300";
  if (status === "ARCHIVED") return "border-slate-500/30 bg-slate-500/10 text-slate-300";
  return "border-amber-500/25 bg-amber-500/10 text-amber-300";
}

export function TeamMemberStatusPanel({
  locale,
  member,
  canPublish,
  canHardDelete,
}: {
  locale: string;
  member: TeamStatusMember;
  canPublish: boolean;
  canHardDelete: boolean;
}) {
  const readiness = getTeamPublishReadiness(member);
  const statusLabel = TEAM_PUBLICATION_LABELS[member.status as TeamPublicationStatusValue] || member.status;

  return (
    <div className="rounded-2xl border border-border/70 bg-surface/50 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Publication status</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusTone(member.status)}`}>
              {statusLabel}
            </span>
            {member.publishedAt ? (
              <span className="text-xs text-muted">
                First published {new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(member.publishedAt)}
              </span>
            ) : null}
            {member.archivedAt ? (
              <span className="text-xs text-muted">
                Archived {new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(member.archivedAt)}
              </span>
            ) : null}
          </div>
        </div>
        {!canPublish ? (
          <p className="max-w-sm text-xs text-muted">
            Your role can view and edit profiles but cannot publish, unpublish or archive them.
          </p>
        ) : null}
      </div>

      {canPublish ? (
        <div className="mt-4 grid gap-3">
          {member.status === "DRAFT" ? (
            <>
              {!readiness.ready ? (
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <TriangleAlert className="size-3.5" /> Not ready to publish yet
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {readiness.issues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <TeamActionForm
                action={publishTeamMemberAction}
                submitLabel="Publish profile"
                pendingLabel="Publishing…"
                compact
                submitDisabled={!readiness.ready}
                helper={
                  readiness.ready
                    ? "Publishing makes the profile visible at its public URL."
                    : "Complete the missing fields above to enable publishing."
                }
              >
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="id" value={member.id} />
              </TeamActionForm>
            </>
          ) : null}

          {member.status === "PUBLISHED" ? (
            <>
              <TeamActionForm
                action={unpublishTeamMemberAction}
                submitLabel="Unpublish to draft"
                pendingLabel="Unpublishing…"
                compact
                helper="Removes the profile from public pages while keeping all content."
              >
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="id" value={member.id} />
              </TeamActionForm>
              <details className="rounded-xl border border-border bg-background p-3">
                <summary className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-muted hover:text-primary">
                  <Archive className="size-3.5" /> Archive this profile
                </summary>
                <p className="mt-2 text-xs leading-5 text-muted">
                  Archiving hides the profile immediately and preserves experience, portfolio items and attributed
                  inquiries. It is the recommended alternative to deletion.
                </p>
                <div className="mt-3">
                  <TeamActionForm
                    action={archiveTeamMemberAction}
                    submitLabel="Archive profile"
                    pendingLabel="Archiving…"
                    compact
                  >
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="id" value={member.id} />
                  </TeamActionForm>
                </div>
              </details>
            </>
          ) : null}

          {member.status === "ARCHIVED" ? (
            <>
              <TeamActionForm
                action={restoreTeamMemberAction}
                submitLabel="Restore as draft"
                pendingLabel="Restoring…"
                compact
                helper="Restoring returns the profile to draft so you can review it before publishing again."
              >
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="id" value={member.id} />
              </TeamActionForm>
              {canHardDelete ? (
                <details className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
                  <summary className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-rose-300">
                    <Trash2 className="size-3.5" /> Permanently delete archived profile
                  </summary>
                  <p className="mt-2 text-xs leading-5 text-rose-200/80">
                    This cannot be undone. The profile and its child records are removed; existing inquiries keep their
                    history with the attribution cleared. Uploaded Cloudinary media is cleaned up best-effort.
                  </p>
                  <div className="mt-3">
                    <TeamActionForm
                      action={deleteTeamMemberAction}
                      submitLabel="Permanently delete profile"
                      pendingLabel="Deleting…"
                      compact
                      danger
                    >
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={member.id} />
                      <label className={teamLabelClass}>
                        Type the exact slug to confirm: <span className="font-mono normal-case tracking-normal text-rose-200">{member.slug}</span>
                        <input
                          name="confirmSlug"
                          required
                          autoComplete="off"
                          placeholder={member.slug}
                          className={`${teamInputClass} font-mono text-xs normal-case tracking-normal`}
                        />
                      </label>
                    </TeamActionForm>
                  </div>
                </details>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <BadgeCheck className="size-3.5" /> Only a super administrator can permanently delete archived profiles.
                </p>
              )}
            </>
          ) : null}
        </div>
      ) : null}

      {member.status === "ARCHIVED" ? (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
          <RotateCcw className="size-3.5" /> Archived profiles are never visible publicly.
        </p>
      ) : null}
    </div>
  );
}
