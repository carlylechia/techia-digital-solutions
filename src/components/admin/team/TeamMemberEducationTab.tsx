import { Award, GraduationCap, Plus, Trash2 } from "lucide-react";
import { TeamActionForm } from "./TeamActionForm";
import {
  teamHintClass,
  teamInputClass,
  teamLabelClass,
  teamSectionClass,
  teamTextareaClass,
} from "./team-form-styles";
import {
  createTeamCertificationAction,
  createTeamEducationAction,
  deleteTeamCertificationAction,
  deleteTeamEducationAction,
  updateTeamCertificationAction,
  updateTeamEducationAction,
} from "@/app/[locale]/admin/team/actions";

export type TeamEducationRow = {
  id: string;
  institution: string;
  qualificationEn: string;
  qualificationFr: string | null;
  fieldOfStudy: string | null;
  descriptionEn: string | null;
  descriptionFr: string | null;
  startDate: Date | null;
  endDate: Date | null;
  credentialUrl: string | null;
  sortOrder: number;
};

export type TeamCertificationRow = {
  id: string;
  name: string;
  issuingOrganization: string;
  issueDate: Date | null;
  expiryDate: Date | null;
  credentialId: string | null;
  credentialUrl: string | null;
  description: string | null;
  sortOrder: number;
};

function dateInput(value: Date | null | undefined) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function EducationFields({ item }: { item?: TeamEducationRow }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className={teamLabelClass}>
        Institution *
        <input name="institution" required maxLength={160} defaultValue={item?.institution || ""} className={teamInputClass} />
      </label>
      <label className={teamLabelClass}>
        Qualification (English) *
        <input name="qualificationEn" required maxLength={160} defaultValue={item?.qualificationEn || ""} className={teamInputClass} />
      </label>
      <label className={teamLabelClass}>
        Qualification (French)
        <input name="qualificationFr" maxLength={160} defaultValue={item?.qualificationFr || ""} className={teamInputClass} />
      </label>
      <label className={teamLabelClass}>
        Field of study
        <input name="fieldOfStudy" maxLength={120} defaultValue={item?.fieldOfStudy || ""} className={teamInputClass} />
      </label>
      <label className={teamLabelClass}>
        Start date
        <input name="startDate" type="date" defaultValue={dateInput(item?.startDate)} className={teamInputClass} />
      </label>
      <label className={teamLabelClass}>
        End date
        <input name="endDate" type="date" defaultValue={dateInput(item?.endDate)} className={teamInputClass} />
      </label>
      <label className={`${teamLabelClass} sm:col-span-2`}>
        Credential URL
        <input name="credentialUrl" type="url" maxLength={500} defaultValue={item?.credentialUrl || ""} placeholder="https://…" className={teamInputClass} />
        <span className={teamHintClass}>Optional public https:// link.</span>
      </label>
      <label className={`${teamLabelClass} sm:col-span-2`}>
        Description (English)
        <textarea name="descriptionEn" maxLength={3000} defaultValue={item?.descriptionEn || ""} className={teamTextareaClass} />
      </label>
      <label className={`${teamLabelClass} sm:col-span-2`}>
        Description (French)
        <textarea name="descriptionFr" maxLength={3000} defaultValue={item?.descriptionFr || ""} className={teamTextareaClass} />
      </label>
      <label className={teamLabelClass}>
        Sort order
        <input name="sortOrder" type="number" min={0} max={9999} defaultValue={item?.sortOrder ?? 0} className={teamInputClass} />
      </label>
    </div>
  );
}

function CertificationFields({ item }: { item?: TeamCertificationRow }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className={teamLabelClass}>
        Certification name *
        <input name="name" required maxLength={160} defaultValue={item?.name || ""} className={teamInputClass} />
      </label>
      <label className={teamLabelClass}>
        Issuing organization *
        <input name="issuingOrganization" required maxLength={160} defaultValue={item?.issuingOrganization || ""} className={teamInputClass} />
      </label>
      <label className={teamLabelClass}>
        Issue date
        <input name="issueDate" type="date" defaultValue={dateInput(item?.issueDate)} className={teamInputClass} />
      </label>
      <label className={teamLabelClass}>
        Expiry date
        <input name="expiryDate" type="date" defaultValue={dateInput(item?.expiryDate)} className={teamInputClass} />
      </label>
      <label className={teamLabelClass}>
        Credential ID
        <input name="credentialId" maxLength={120} defaultValue={item?.credentialId || ""} className={teamInputClass} />
      </label>
      <label className={teamLabelClass}>
        Credential URL
        <input name="credentialUrl" type="url" maxLength={500} defaultValue={item?.credentialUrl || ""} placeholder="https://…" className={teamInputClass} />
      </label>
      <label className={`${teamLabelClass} sm:col-span-2`}>
        Description
        <textarea name="description" maxLength={3000} defaultValue={item?.description || ""} className={teamTextareaClass} />
      </label>
      <label className={teamLabelClass}>
        Sort order
        <input name="sortOrder" type="number" min={0} max={9999} defaultValue={item?.sortOrder ?? 0} className={teamInputClass} />
      </label>
    </div>
  );
}

export function TeamMemberEducationTab({
  locale,
  memberId,
  educations,
  certifications,
  canManage,
}: {
  locale: string;
  memberId: string;
  educations: TeamEducationRow[];
  certifications: TeamCertificationRow[];
  canManage: boolean;
}) {
  return (
    <div className="grid gap-5">
      <div className="rounded-2xl border border-border/70 bg-surface/40 p-4">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent">
          <GraduationCap className="size-3.5" /> Education & certifications
        </p>
        <p className="mt-1 text-sm leading-6 text-muted">
          Academic background and credentials are displayed on the public profile. French fields fall back to English
          when empty.
        </p>
      </div>

      <section className="grid gap-3">
        <h3 className="text-sm font-semibold text-primary">Education</h3>
        {educations.length ? (
          educations.map((item) => (
            <div key={item.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-primary">{item.qualificationEn}</p>
                  <p className="mt-0.5 text-sm text-muted">
                    {item.institution}
                    {item.fieldOfStudy ? ` · ${item.fieldOfStudy}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {dateInput(item.startDate) || "—"} — {dateInput(item.endDate) || "—"}
                  </p>
                </div>
                <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] text-muted">
                  Order {item.sortOrder}
                </span>
              </div>
              {canManage ? (
                <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-start">
                  <details className="rounded-xl border border-border bg-surface/50 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-primary">Edit education</summary>
                    <div className="mt-3">
                      <TeamActionForm action={updateTeamEducationAction} submitLabel="Save education" compact>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="teamMemberId" value={memberId} />
                        <input type="hidden" name="id" value={item.id} />
                        <EducationFields item={item} />
                      </TeamActionForm>
                    </div>
                  </details>
                  <details className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3">
                    <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-rose-300">
                      <Trash2 className="size-3.5" /> Remove
                    </summary>
                    <div className="mt-3">
                      <TeamActionForm action={deleteTeamEducationAction} submitLabel="Remove education" compact danger>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="teamMemberId" value={memberId} />
                        <input type="hidden" name="id" value={item.id} />
                      </TeamActionForm>
                    </div>
                  </details>
                </div>
              ) : null}
            </div>
          ))
        ) : (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
            No education entries yet.
          </p>
        )}

        {canManage ? (
          <div className={teamSectionClass}>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent">
              <Plus className="size-3.5" /> Add education
            </p>
            <div className="mt-4">
              <TeamActionForm action={createTeamEducationAction} submitLabel="Add education entry" compact>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="teamMemberId" value={memberId} />
                <EducationFields />
              </TeamActionForm>
            </div>
          </div>
        ) : null}
      </section>

      <section className="grid gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-primary">
          <Award className="size-4 text-accent" /> Certifications
        </h3>
        {certifications.length ? (
          certifications.map((item) => (
            <div key={item.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-primary">{item.name}</p>
                  <p className="mt-0.5 text-sm text-muted">{item.issuingOrganization}</p>
                  <p className="mt-1 text-xs text-muted">
                    {dateInput(item.issueDate) || "No issue date"}
                    {item.expiryDate ? ` — ${dateInput(item.expiryDate)}` : ""}
                    {item.credentialId ? ` · ID ${item.credentialId}` : ""}
                  </p>
                </div>
                <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] text-muted">
                  Order {item.sortOrder}
                </span>
              </div>
              {canManage ? (
                <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-start">
                  <details className="rounded-xl border border-border bg-surface/50 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-primary">Edit certification</summary>
                    <div className="mt-3">
                      <TeamActionForm action={updateTeamCertificationAction} submitLabel="Save certification" compact>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="teamMemberId" value={memberId} />
                        <input type="hidden" name="id" value={item.id} />
                        <CertificationFields item={item} />
                      </TeamActionForm>
                    </div>
                  </details>
                  <details className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3">
                    <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-rose-300">
                      <Trash2 className="size-3.5" /> Remove
                    </summary>
                    <div className="mt-3">
                      <TeamActionForm action={deleteTeamCertificationAction} submitLabel="Remove certification" compact danger>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="teamMemberId" value={memberId} />
                        <input type="hidden" name="id" value={item.id} />
                      </TeamActionForm>
                    </div>
                  </details>
                </div>
              ) : null}
            </div>
          ))
        ) : (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
            No certifications yet.
          </p>
        )}

        {canManage ? (
          <div className={teamSectionClass}>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent">
              <Plus className="size-3.5" /> Add certification
            </p>
            <div className="mt-4">
              <TeamActionForm action={createTeamCertificationAction} submitLabel="Add certification" compact>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="teamMemberId" value={memberId} />
                <CertificationFields />
              </TeamActionForm>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
