import { notFound, redirect } from "next/navigation";
import { Plus, Trash2, Wrench } from "lucide-react";
import { isLocale } from "@/content/site";
import { hasPermission } from "@/lib/admin/permissions";
import { getAdminSessionUser } from "@/lib/admin/session";
import { listTeamSkillsAdmin } from "@/lib/team/admin-data";
import { TeamActionForm } from "@/components/admin/team/TeamActionForm";
import { TeamSlugField } from "@/components/admin/team/TeamSlugField";
import {
  teamInputClass,
  teamLabelClass,
  teamTextareaClass,
} from "@/components/admin/team/team-form-styles";
import {
  createTeamSkillAction,
  deleteTeamSkillAction,
  updateTeamSkillAction,
} from "../actions";

export const dynamic = "force-dynamic";

function SkillFields({
  skill,
}: {
  skill?: {
    name: string;
    slug: string;
    category: string | null;
    description: string | null;
  };
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={teamLabelClass}>
          Skill name
          <input
            name="name"
            required
            maxLength={80}
            defaultValue={skill?.name ?? ""}
            placeholder="Brand strategy"
            className={teamInputClass}
          />
        </label>
        <label className={teamLabelClass}>
          Category
          <input
            name="category"
            maxLength={80}
            defaultValue={skill?.category ?? ""}
            placeholder="Strategy"
            className={teamInputClass}
          />
        </label>
      </div>

      <TeamSlugField
        name="slug"
        defaultValue={skill?.slug ?? ""}
        sourceField="name"
        label="Skill slug"
        hint="Lowercase letters, numbers and single hyphens. Leave blank to generate from the skill name."
      />

      <label className={teamLabelClass}>
        Description
        <textarea
          name="description"
          maxLength={500}
          defaultValue={skill?.description ?? ""}
          className={teamTextareaClass}
        />
      </label>
    </>
  );
}

export default async function AdminTeamSkillsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale;

  const actor = await getAdminSessionUser();
  if (!actor) redirect(`/${locale}/admin`);
  if (!hasPermission(actor.permissions, "team.view")) redirect(`/${locale}/admin`);
  const canManage = hasPermission(actor.permissions, "team.manage");

  const skills = await listTeamSkillsAdmin();

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-primary">
            <Wrench className="size-5 text-accent" /> Skills
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Skills are reusable tags assigned to professional profiles. A skill assigned to any profile cannot be
            deleted until it is removed from those profiles.
          </p>
        </div>
        <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted">
          {skills.length} skill{skills.length === 1 ? "" : "s"}
        </span>
      </div>

      {canManage ? (
        <details className="rounded-2xl border border-border/70 bg-surface/50 p-4 sm:p-5">
          <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-primary">
            <Plus className="size-4 text-accent" /> Add a skill
          </summary>
          <div className="mt-4">
            <TeamActionForm
              action={createTeamSkillAction}
              submitLabel="Create skill"
              pendingLabel="Creating…"
              className="rounded-2xl border border-border/70 bg-background/60 p-4 sm:p-5"
            >
              <SkillFields />
            </TeamActionForm>
          </div>
        </details>
      ) : null}

      {skills.length ? (
        <div className="grid gap-3">
          {skills.map((skill) => {
            const assigned = skill.memberCount > 0;
            return (
              <article
                key={skill.id}
                className="rounded-2xl border border-border/70 bg-background/70 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-primary">{skill.name}</h3>
                      {skill.category ? (
                        <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted">
                          {skill.category}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 break-all font-mono text-[11px] text-muted">
                      /{skill.slug}
                    </p>
                    {skill.description ? (
                      <p className="mt-2 max-w-2xl text-xs leading-6 text-muted">
                        {skill.description}
                      </p>
                    ) : null}
                    <p className="mt-2 text-xs text-muted">
                      Assigned to {skill.memberCount} profile{skill.memberCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>

                {canManage ? (
                  <div className="mt-4 grid gap-3">
                    <details className="rounded-xl border border-border bg-surface/40 p-3">
                      <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-primary">
                        Edit skill
                      </summary>
                      <div className="mt-3">
                        <TeamActionForm
                          action={updateTeamSkillAction}
                          submitLabel="Save skill"
                          pendingLabel="Saving…"
                          compact
                        >
                          <input type="hidden" name="id" value={skill.id} />
                          <SkillFields skill={skill} />
                        </TeamActionForm>
                      </div>
                    </details>

                    <details className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3">
                      <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-rose-300">
                        <Trash2 className="size-3.5" /> Delete skill
                      </summary>
                      <div className="mt-3">
                        <TeamActionForm
                          action={deleteTeamSkillAction}
                          submitLabel="Delete skill"
                          pendingLabel="Deleting…"
                          compact
                          danger
                          submitDisabled={assigned}
                          helper={
                            assigned
                              ? `Remove “${skill.name}” from ${skill.memberCount} profile${skill.memberCount === 1 ? "" : "s"} before deleting it.`
                              : undefined
                          }
                        >
                          <input type="hidden" name="id" value={skill.id} />
                          <p className="text-xs text-muted">
                            {assigned
                              ? "Deletion is blocked while this skill is assigned to profiles."
                              : "This skill is not assigned to any profile and can be safely deleted."}
                          </p>
                        </TeamActionForm>
                      </div>
                    </details>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <Wrench className="mx-auto size-8 text-muted" aria-hidden="true" />
          <p className="mt-3 text-lg font-semibold text-primary">No skills yet.</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            {canManage
              ? "Create skills to assign them to professional profiles from the profile editor."
              : "Skills will appear here once an administrator creates them."}
          </p>
        </div>
      )}
    </div>
  );
}
