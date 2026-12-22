import { TeamActionForm } from "./TeamActionForm";
import {
  teamHintClass,
  teamInputClass,
  teamLabelClass,
  teamSectionClass,
  teamTextareaClass,
} from "./team-form-styles";
import type { TeamActionState } from "@/lib/team/types";

export type TeamBioMember = {
  id: string;
  shortBioEn: string;
  shortBioFr: string | null;
  biographyEn: string | null;
  biographyFr: string | null;
  philosophyEn: string | null;
  philosophyFr: string | null;
};

export function TeamMemberBioForm({
  locale,
  member,
  action,
}: {
  locale: string;
  member: TeamBioMember;
  action: (state: TeamActionState, formData: FormData) => Promise<TeamActionState>;
}) {
  return (
    <TeamActionForm action={action} submitLabel="Save biography" helper="English is required for publishing. French falls back to English when empty.">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="id" value={member.id} />

      <div className={teamSectionClass}>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Short biography</p>
        <p className="mt-1 text-xs text-muted">Shown on directory cards, the profile hero and search/SEO fallbacks.</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <label className={teamLabelClass}>
            Short bio (English) *
            <textarea
              name="shortBioEn"
              required
              minLength={20}
              maxLength={700}
              defaultValue={member.shortBioEn || ""}
              className={teamTextareaClass}
            />
            <span className={teamHintClass}>20–700 characters. Required before publishing.</span>
          </label>
          <label className={teamLabelClass}>
            Short bio (French)
            <textarea
              name="shortBioFr"
              maxLength={700}
              defaultValue={member.shortBioFr || ""}
              className={teamTextareaClass}
            />
            <span className={teamHintClass}>Optional. Never machine-translated.</span>
          </label>
        </div>
      </div>

      <div className={teamSectionClass}>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Full biography</p>
        <p className="mt-1 text-xs text-muted">Plain text. Separate paragraphs with a blank line; HTML is never rendered.</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <label className={teamLabelClass}>
            Biography (English)
            <textarea name="biographyEn" maxLength={12000} defaultValue={member.biographyEn || ""} className={`${teamTextareaClass} min-h-48`} />
          </label>
          <label className={teamLabelClass}>
            Biography (French)
            <textarea name="biographyFr" maxLength={12000} defaultValue={member.biographyFr || ""} className={`${teamTextareaClass} min-h-48`} />
          </label>
        </div>
      </div>

      <div className={teamSectionClass}>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Professional philosophy</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <label className={teamLabelClass}>
            Philosophy (English)
            <textarea name="philosophyEn" maxLength={5000} defaultValue={member.philosophyEn || ""} className={`${teamTextareaClass} min-h-36`} />
          </label>
          <label className={teamLabelClass}>
            Philosophy (French)
            <textarea name="philosophyFr" maxLength={5000} defaultValue={member.philosophyFr || ""} className={`${teamTextareaClass} min-h-36`} />
          </label>
        </div>
      </div>
    </TeamActionForm>
  );
}

export type TeamSeoMember = {
  id: string;
  slug: string;
  displayName: string;
  professionalTitleEn: string;
  professionalTitleFr: string | null;
  seoTitleEn: string | null;
  seoTitleFr: string | null;
  seoDescriptionEn: string | null;
  seoDescriptionFr: string | null;
};

export function TeamMemberSeoForm({
  locale,
  member,
  action,
}: {
  locale: string;
  member: TeamSeoMember;
  action: (state: TeamActionState, formData: FormData) => Promise<TeamActionState>;
}) {
  return (
    <TeamActionForm action={action} submitLabel="Save SEO settings" helper="Leave fields blank to use the profile name, title and short bio automatically.">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="id" value={member.id} />

      <div className={teamSectionClass}>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Search appearance</p>
        <div className="mt-3 rounded-xl border border-border bg-background p-4 text-xs text-muted">
          <p className="break-all font-mono text-[11px] text-emerald-400">
            https://techiadigital.com/{locale}/team/{member.slug}
          </p>
          <p className="mt-2 text-sm font-semibold text-primary">
            {member.seoTitleEn || `${member.displayName} — ${member.professionalTitleEn} | teChia Digital Solutions`}
          </p>
          <p className="mt-1 leading-5">
            {member.seoDescriptionEn || "Uses the English short biography as the meta description fallback."}
          </p>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <label className={teamLabelClass}>
            SEO title (English)
            <input name="seoTitleEn" maxLength={80} defaultValue={member.seoTitleEn || ""} className={teamInputClass} placeholder={`${member.displayName} — ${member.professionalTitleEn}`} />
            <span className={teamHintClass}>Max 80 characters. Falls back to name + title.</span>
          </label>
          <label className={teamLabelClass}>
            SEO title (French)
            <input name="seoTitleFr" maxLength={80} defaultValue={member.seoTitleFr || ""} className={teamInputClass} placeholder={member.professionalTitleFr ? `${member.displayName} — ${member.professionalTitleFr}` : "Optional French title"} />
            <span className={teamHintClass}>Falls back to English metadata when empty.</span>
          </label>
          <label className={teamLabelClass}>
            SEO description (English)
            <textarea name="seoDescriptionEn" maxLength={200} defaultValue={member.seoDescriptionEn || ""} className={`${teamTextareaClass} min-h-24`} />
            <span className={teamHintClass}>Max 200 characters. Falls back to the short bio.</span>
          </label>
          <label className={teamLabelClass}>
            SEO description (French)
            <textarea name="seoDescriptionFr" maxLength={200} defaultValue={member.seoDescriptionFr || ""} className={`${teamTextareaClass} min-h-24`} />
            <span className={teamHintClass}>Falls back to the English description when empty.</span>
          </label>
        </div>
      </div>
    </TeamActionForm>
  );
}
