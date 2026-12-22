import { notFound, redirect } from "next/navigation";
import { LayoutGrid, Plus, Trash2 } from "lucide-react";
import { isLocale } from "@/content/site";
import { hasPermission } from "@/lib/admin/permissions";
import { getAdminSessionUser } from "@/lib/admin/session";
import { listTeamDepartmentsAdmin } from "@/lib/team/admin-data";
import {
  TEAM_DEPARTMENT_ICONS,
  TEAM_DEPARTMENT_ICON_LABELS,
  type TeamDepartmentIconValue,
} from "@/lib/team/constants";
import { TeamActionForm } from "@/components/admin/team/TeamActionForm";
import { TeamSlugField } from "@/components/admin/team/TeamSlugField";
import {
  teamCheckboxClass,
  teamInputClass,
  teamLabelClass,
  teamTextareaClass,
} from "@/components/admin/team/team-form-styles";
import {
  createTeamDepartmentAction,
  deleteTeamDepartmentAction,
  updateTeamDepartmentAction,
} from "../actions";

export const dynamic = "force-dynamic";

function DepartmentFields({
  department,
}: {
  department?: {
    nameEn: string;
    nameFr: string;
    slug: string;
    descriptionEn: string | null;
    descriptionFr: string | null;
    icon: string | null;
    sortOrder: number;
    isActive: boolean;
  };
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={teamLabelClass}>
          Name (EN)
          <input
            name="nameEn"
            required
            maxLength={100}
            defaultValue={department?.nameEn ?? ""}
            placeholder="Design & Brand"
            className={teamInputClass}
          />
        </label>
        <label className={teamLabelClass}>
          Name (FR)
          <input
            name="nameFr"
            required
            maxLength={100}
            defaultValue={department?.nameFr ?? ""}
            placeholder="Design et marque"
            className={teamInputClass}
          />
        </label>
      </div>

      <TeamSlugField
        name="slug"
        defaultValue={department?.slug ?? ""}
        sourceField="nameEn"
        label="Department slug"
        hint="Lowercase letters, numbers and single hyphens. Leave blank to generate from the English name."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={teamLabelClass}>
          Description (EN)
          <textarea
            name="descriptionEn"
            maxLength={800}
            defaultValue={department?.descriptionEn ?? ""}
            className={teamTextareaClass}
          />
        </label>
        <label className={teamLabelClass}>
          Description (FR)
          <textarea
            name="descriptionFr"
            maxLength={800}
            defaultValue={department?.descriptionFr ?? ""}
            className={teamTextareaClass}
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <label className={teamLabelClass}>
          Icon
          <select
            name="icon"
            defaultValue={department?.icon ?? ""}
            className={teamInputClass}
          >
            <option value="">No icon</option>
            {TEAM_DEPARTMENT_ICONS.map((icon) => (
              <option key={icon} value={icon}>
                {TEAM_DEPARTMENT_ICON_LABELS[icon as TeamDepartmentIconValue]}
              </option>
            ))}
          </select>
        </label>
        <label className={teamLabelClass}>
          Sort order
          <input
            name="sortOrder"
            type="number"
            min={0}
            max={9999}
            defaultValue={department?.sortOrder ?? 0}
            className={teamInputClass}
          />
        </label>
      </div>

      <label className="flex items-center gap-2.5 text-sm font-medium text-primary">
        <input
          name="isActive"
          type="checkbox"
          defaultChecked={department?.isActive ?? true}
          className={teamCheckboxClass}
        />
        Active (shown as a directory filter and on profiles)
      </label>
    </>
  );
}

export default async function AdminTeamDepartmentsPage({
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

  const departments = await listTeamDepartmentsAdmin();

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-primary">
            <LayoutGrid className="size-5 text-accent" /> Departments
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Departments group professionals in the public directory filter. Deactivate a department to hide it
            publicly without removing it; deleting a department requires reassigning its profiles first.
          </p>
        </div>
        <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted">
          {departments.length} department{departments.length === 1 ? "" : "s"}
        </span>
      </div>

      {canManage ? (
        <details className="rounded-2xl border border-border/70 bg-surface/50 p-4 sm:p-5">
          <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-primary">
            <Plus className="size-4 text-accent" /> Add a department
          </summary>
          <div className="mt-4">
            <TeamActionForm
              action={createTeamDepartmentAction}
              submitLabel="Create department"
              pendingLabel="Creating…"
              className="rounded-2xl border border-border/70 bg-background/60 p-4 sm:p-5"
            >
              <DepartmentFields />
            </TeamActionForm>
          </div>
        </details>
      ) : null}

      {departments.length ? (
        <div className="grid gap-3">
          {departments.map((department) => {
            const otherDepartments = departments.filter((item) => item.id !== department.id);
            const deleteBlocked = department.memberCount > 0 && otherDepartments.length === 0;
            return (
              <article
                key={department.id}
                className="rounded-2xl border border-border/70 bg-background/70 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-primary">
                        {department.nameEn}
                      </h3>
                      <span className="text-sm text-muted">/ {department.nameFr}</span>
                      {!department.isActive ? (
                        <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                          Inactive
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 break-all font-mono text-[11px] text-muted">
                      /{department.slug}
                    </p>
                    {department.descriptionEn || department.descriptionFr ? (
                      <p className="mt-2 max-w-2xl text-xs leading-6 text-muted">
                        {department.descriptionEn || department.descriptionFr}
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      <span>
                        {department.memberCount} profile{department.memberCount === 1 ? "" : "s"}
                      </span>
                      <span>· Order {department.sortOrder}</span>
                      <span>
                        ·{" "}
                        {department.icon
                          ? TEAM_DEPARTMENT_ICON_LABELS[department.icon as TeamDepartmentIconValue] || department.icon
                          : "No icon"}
                      </span>
                    </div>
                  </div>
                </div>

                {canManage ? (
                  <div className="mt-4 grid gap-3">
                    <details className="rounded-xl border border-border bg-surface/40 p-3">
                      <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-primary">
                        Edit department
                      </summary>
                      <div className="mt-3">
                        <TeamActionForm
                          action={updateTeamDepartmentAction}
                          submitLabel="Save department"
                          pendingLabel="Saving…"
                          compact
                        >
                          <input type="hidden" name="id" value={department.id} />
                          <DepartmentFields department={department} />
                        </TeamActionForm>
                      </div>
                    </details>

                    <details className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3">
                      <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-rose-300">
                        <Trash2 className="size-3.5" /> Delete department
                      </summary>
                      <div className="mt-3">
                        <TeamActionForm
                          action={deleteTeamDepartmentAction}
                          submitLabel="Delete department"
                          pendingLabel="Deleting…"
                          compact
                          danger
                          submitDisabled={deleteBlocked}
                          helper={
                            deleteBlocked
                              ? "Create another department first so assigned profiles can be reassigned."
                              : department.memberCount > 0
                                ? "Profiles in this department will be reassigned to the selected department."
                                : undefined
                          }
                        >
                          <input type="hidden" name="id" value={department.id} />
                          {department.memberCount > 0 ? (
                            <label className={teamLabelClass}>
                              Reassign {department.memberCount} profile
                              {department.memberCount === 1 ? "" : "s"} to
                              <select
                                name="reassignTo"
                                required
                                defaultValue=""
                                className={teamInputClass}
                              >
                                <option value="" disabled>
                                  Select a department
                                </option>
                                {otherDepartments.map((target) => (
                                  <option key={target.id} value={target.id}>
                                    {target.nameEn} / {target.nameFr}
                                  </option>
                                ))}
                              </select>
                            </label>
                          ) : (
                            <p className="text-xs text-muted">
                              No profiles are assigned to this department. Deletion removes only the department.
                            </p>
                          )}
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
          <LayoutGrid className="mx-auto size-8 text-muted" aria-hidden="true" />
          <p className="mt-3 text-lg font-semibold text-primary">No departments yet.</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            {canManage
              ? "Add departments to organize professionals and power the public directory filter."
              : "Departments will appear here once an administrator creates them."}
          </p>
        </div>
      )}
    </div>
  );
}
