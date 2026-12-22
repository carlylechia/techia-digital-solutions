import Link from "next/link";
import { Plus, Trash2, Wrench } from "lucide-react";
import { TeamActionForm } from "./TeamActionForm";
import {
  teamCheckboxClass,
  teamHintClass,
  teamInputClass,
  teamLabelClass,
  teamSectionClass,
} from "./team-form-styles";
import {
  addTeamMemberSkillAction,
  removeTeamMemberSkillAction,
  updateTeamMemberSkillAction,
} from "@/app/[locale]/admin/team/actions";

type AssignedSkill = {
  skillId: string;
  isFeatured: boolean;
  sortOrder: number;
  proficiencyLevel: string | null;
  skill: { id: string; name: string; slug: string; category: string | null };
};

export function TeamMemberSkillsTab({
  locale,
  memberId,
  assigned,
  allSkills,
  canManage,
}: {
  locale: string;
  memberId: string;
  assigned: AssignedSkill[];
  allSkills: Array<{ id: string; name: string; slug: string; category: string | null }>;
  canManage: boolean;
}) {
  const assignedIds = new Set(assigned.map((entry) => entry.skillId));
  const available = allSkills.filter((skill) => !assignedIds.has(skill.id));

  return (
    <div className="grid gap-4">
      <div className="rounded-2xl border border-border/70 bg-surface/40 p-4">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Skills & expertise</p>
        <p className="mt-1 text-sm leading-6 text-muted">
          Featured skills appear first on directory cards and profile headers. Proficiency is optional and only ever
          shown when entered here.
        </p>
      </div>

      {assigned.length ? (
        <div className="grid gap-3">
          {assigned.map((entry) => (
            <div key={entry.skillId} className="rounded-2xl border border-border/70 bg-background/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-primary">{entry.skill.name}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {entry.skill.category || "Uncategorised"} · /{entry.skill.slug}
                    {entry.isFeatured ? " · Featured" : ""}
                  </p>
                </div>
                <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] text-muted">
                  Order {entry.sortOrder}
                </span>
              </div>

              {canManage ? (
                <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-start">
                  <details className="rounded-xl border border-border bg-surface/50 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-primary">
                      Edit skill settings
                    </summary>
                    <div className="mt-3">
                      <TeamActionForm
                        action={updateTeamMemberSkillAction}
                        submitLabel="Save skill"
                        compact
                      >
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="teamMemberId" value={memberId} />
                        <input type="hidden" name="skillId" value={entry.skillId} />
                        <div className="grid gap-3 sm:grid-cols-3">
                          <label className={teamLabelClass}>
                            Proficiency label
                            <input
                              name="proficiencyLevel"
                              maxLength={40}
                              defaultValue={entry.proficiencyLevel || ""}
                              placeholder="e.g. Advanced"
                              className={teamInputClass}
                            />
                          </label>
                          <label className={teamLabelClass}>
                            Sort order
                            <input
                              name="sortOrder"
                              type="number"
                              min={0}
                              max={9999}
                              defaultValue={entry.sortOrder}
                              className={teamInputClass}
                            />
                          </label>
                          <label className="flex items-end gap-2 pb-2 text-sm font-medium text-primary">
                            <input
                              type="checkbox"
                              name="isFeatured"
                              defaultChecked={entry.isFeatured}
                              className={teamCheckboxClass}
                            />
                            Featured skill
                          </label>
                        </div>
                      </TeamActionForm>
                    </div>
                  </details>
                  <details className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3">
                    <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-rose-300">
                      <Trash2 className="size-3.5" /> Remove
                    </summary>
                    <div className="mt-3">
                      <TeamActionForm
                        action={removeTeamMemberSkillAction}
                        submitLabel="Remove skill"
                        compact
                        danger
                      >
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="teamMemberId" value={memberId} />
                        <input type="hidden" name="skillId" value={entry.skillId} />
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
          <Wrench className="mx-auto size-6 text-muted" aria-hidden="true" />
          <p className="mt-2 font-semibold text-primary">No skills assigned yet.</p>
        </div>
      )}

      {canManage ? (
        <div className={teamSectionClass}>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent">
            <Plus className="size-3.5" /> Add a skill
          </p>
          {available.length ? (
            <div className="mt-4">
              <TeamActionForm action={addTeamMemberSkillAction} submitLabel="Add skill to profile" compact>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="teamMemberId" value={memberId} />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className={`${teamLabelClass} sm:col-span-2`}>
                    Skill *
                    <select name="skillId" required className={teamInputClass} defaultValue="">
                      <option value="" disabled>
                        Select a skill
                      </option>
                      {available.map((skill) => (
                        <option key={skill.id} value={skill.id}>
                          {skill.name}
                          {skill.category ? ` · ${skill.category}` : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={teamLabelClass}>
                    Proficiency label
                    <input name="proficiencyLevel" maxLength={40} placeholder="Optional" className={teamInputClass} />
                  </label>
                  <label className={teamLabelClass}>
                    Sort order
                    <input name="sortOrder" type="number" min={0} max={9999} defaultValue={0} className={teamInputClass} />
                  </label>
                </div>
                <label className="flex items-center gap-2 text-sm font-medium text-primary">
                  <input type="checkbox" name="isFeatured" className={teamCheckboxClass} />
                  Feature this skill on cards and headers
                </label>
                <span className={teamHintClass}>
                  Need a new skill?{" "}
                  <Link href={`/${locale}/admin/team/skills`} className="font-semibold text-accent hover:underline">
                    Manage the skills catalog
                  </Link>
                  .
                </span>
              </TeamActionForm>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">
              Every skill in the catalog is already assigned, or the catalog is empty.{" "}
              <Link href={`/${locale}/admin/team/skills`} className="font-semibold text-accent hover:underline">
                Manage skills
              </Link>
              .
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
