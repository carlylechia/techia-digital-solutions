import { Link2, Plus, Trash2 } from "lucide-react";
import { TeamActionForm } from "./TeamActionForm";
import {
  teamHintClass,
  teamInputClass,
  teamLabelClass,
  teamSectionClass,
} from "./team-form-styles";
import {
  createTeamSocialLinkAction,
  deleteTeamSocialLinkAction,
  updateTeamSocialLinkAction,
} from "@/app/[locale]/admin/team/actions";
import { TEAM_SOCIAL_PLATFORM_LABELS, TEAM_SOCIAL_PLATFORMS } from "@/lib/team/constants";

export type TeamSocialRow = {
  id: string;
  platform: string;
  label: string | null;
  url: string;
  sortOrder: number;
};

function SocialFields({ item }: { item?: TeamSocialRow }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className={teamLabelClass}>
        Platform *
        <select name="platform" required defaultValue={item?.platform || "LINKEDIN"} className={teamInputClass}>
          {TEAM_SOCIAL_PLATFORMS.map((platform) => (
            <option key={platform} value={platform}>
              {TEAM_SOCIAL_PLATFORM_LABELS[platform]}
            </option>
          ))}
        </select>
      </label>
      <label className={teamLabelClass}>
        Label
        <input name="label" maxLength={80} defaultValue={item?.label || ""} placeholder="Optional display label" className={teamInputClass} />
      </label>
      <label className={teamLabelClass}>
        URL *
        <input name="url" type="url" required maxLength={500} defaultValue={item?.url || ""} placeholder="https://…" className={teamInputClass} />
        <span className={teamHintClass}>Public https:// link only.</span>
      </label>
      <label className={teamLabelClass}>
        Sort order
        <input name="sortOrder" type="number" min={0} max={9999} defaultValue={item?.sortOrder ?? 0} className={teamInputClass} />
      </label>
    </div>
  );
}

export function TeamMemberSocialTab({
  locale,
  memberId,
  links,
  canManage,
}: {
  locale: string;
  memberId: string;
  links: TeamSocialRow[];
  canManage: boolean;
}) {
  return (
    <div className="grid gap-4">
      <div className="rounded-2xl border border-border/70 bg-surface/40 p-4">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent">
          <Link2 className="size-3.5" /> Professional links
        </p>
        <p className="mt-1 text-sm leading-6 text-muted">
          Public profile links (LinkedIn, GitHub, portfolio, …). They are validated as public https:// URLs and are also
          included in the profile&apos;s structured data.
        </p>
      </div>

      {links.length ? (
        <div className="grid gap-3">
          {links.map((item) => (
            <div key={item.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-primary">
                    {item.label || TEAM_SOCIAL_PLATFORM_LABELS[item.platform as keyof typeof TEAM_SOCIAL_PLATFORM_LABELS] || item.platform}
                  </p>
                  <p className="mt-0.5 break-all text-xs text-muted">{item.url}</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {item.platform} · Order {item.sortOrder}
                  </p>
                </div>
              </div>
              {canManage ? (
                <div className="mt-3 grid gap-3">
                  <details className="rounded-xl border border-border bg-surface/50 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-primary">Edit link</summary>
                    <div className="mt-3">
                      <TeamActionForm action={updateTeamSocialLinkAction} submitLabel="Save link" compact>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="teamMemberId" value={memberId} />
                        <input type="hidden" name="id" value={item.id} />
                        <SocialFields item={item} />
                      </TeamActionForm>
                    </div>
                  </details>
                  <details className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3">
                    <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-rose-300">
                      <Trash2 className="size-3.5" /> Remove link
                    </summary>
                    <div className="mt-3">
                      <TeamActionForm action={deleteTeamSocialLinkAction} submitLabel="Remove link" compact danger>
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
          <Link2 className="mx-auto size-6 text-muted" aria-hidden="true" />
          <p className="mt-2 font-semibold text-primary">No social links yet.</p>
        </div>
      )}

      {canManage ? (
        <div className={teamSectionClass}>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent">
            <Plus className="size-3.5" /> Add professional link
          </p>
          <div className="mt-4">
            <TeamActionForm action={createTeamSocialLinkAction} submitLabel="Add link" compact>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="teamMemberId" value={memberId} />
              <SocialFields />
            </TeamActionForm>
          </div>
        </div>
      ) : null}
    </div>
  );
}
