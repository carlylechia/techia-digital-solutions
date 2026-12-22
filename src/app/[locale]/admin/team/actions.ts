"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/session";
import type { AdminPermission } from "@/lib/admin/permissions";
import { isLocale } from "@/content/site";
import {
  addTeamMemberSkill,
  archiveTeamMember,
  createTeamCertification,
  createTeamDepartment,
  createTeamEducation,
  createTeamExperience,
  createTeamMember,
  createTeamPortfolioItem,
  createTeamSkill,
  createTeamSocialLink,
  deleteTeamCertification,
  deleteTeamDepartment,
  deleteTeamEducation,
  deleteTeamExperience,
  deleteTeamMember,
  deleteTeamPortfolioItem,
  deleteTeamSkill,
  deleteTeamSocialLink,
  publishTeamMember,
  removeTeamMemberSkill,
  reorderTeamMembers,
  restoreTeamMember,
  unpublishTeamMember,
  updateTeamCertification,
  updateTeamDepartment,
  updateTeamEducation,
  updateTeamExperience,
  updateTeamMemberBasic,
  updateTeamMemberBio,
  updateTeamMemberSeo,
  updateTeamMemberSkill,
  updateTeamPortfolioItem,
  updateTeamSkill,
  updateTeamSocialLink,
  type TeamMutationResult,
} from "@/lib/team/service";
import type { TeamActor } from "@/lib/team/authorization";
import { formDataToObject } from "@/lib/team/validation";
import type { TeamActionState } from "@/lib/team/types";

function errorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "Unauthorized") {
    return "Your session expired. Sign in again to manage the team directory.";
  }
  if (message === "Forbidden") {
    return "You do not have permission to perform this action.";
  }
  return "The action could not be completed. Please try again.";
}

function toActor(user: Awaited<ReturnType<typeof requireAdmin>>): TeamActor {
  return {
    id: user.id,
    roleLevel: user.roleLevel,
    permissions: user.permissions,
    email: user.email,
    name: user.name ?? null,
  };
}

function readLocale(formData: FormData) {
  const raw = String(formData.get("locale") || "en");
  return isLocale(raw) ? raw : "en";
}

function state(result: TeamMutationResult): TeamActionState {
  return { ok: result.ok, message: result.message, ts: Date.now() };
}

async function execute(
  permission: AdminPermission,
  formData: FormData,
  handler: (actor: TeamActor, input: Record<string, string | string[]>) => Promise<TeamMutationResult>,
): Promise<TeamActionState> {
  try {
    const user = await requireAdmin(permission);
    const result = await handler(toActor(user), formDataToObject(formData));
    return state(result);
  } catch (error) {
    return { ok: false, message: errorMessage(error), ts: Date.now() };
  }
}

// ─── Members ─────────────────────────────────────────────────────────────────

export async function createTeamMemberAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const locale = readLocale(formData);
  let result: TeamMutationResult;
  try {
    const user = await requireAdmin("team.manage");
    result = await createTeamMember(toActor(user), formDataToObject(formData));
  } catch (error) {
    return { ok: false, message: errorMessage(error), ts: Date.now() };
  }
  if (result.ok && result.data?.id) {
    redirect(`/${locale}/admin/team/${result.data.id}?tab=bio&created=1`);
  }
  return state(result);
}

export async function updateTeamMemberBasicAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.manage", formData, (actor, input) => updateTeamMemberBasic(actor, id, input));
}

export async function updateTeamMemberBioAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.manage", formData, (actor, input) => updateTeamMemberBio(actor, id, input));
}

export async function updateTeamMemberSeoAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.manage", formData, (actor, input) => updateTeamMemberSeo(actor, id, input));
}

export async function publishTeamMemberAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.publish", formData, (actor) => publishTeamMember(actor, id));
}

export async function unpublishTeamMemberAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.publish", formData, (actor) => unpublishTeamMember(actor, id));
}

export async function archiveTeamMemberAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.publish", formData, (actor) => archiveTeamMember(actor, id));
}

export async function restoreTeamMemberAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.publish", formData, (actor) => restoreTeamMember(actor, id));
}

export async function deleteTeamMemberAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const locale = readLocale(formData);
  const id = String(formData.get("id") || "");
  let result: TeamMutationResult;
  try {
    const user = await requireAdmin("team.publish");
    result = await deleteTeamMember(toActor(user), id, formDataToObject(formData));
  } catch (error) {
    return { ok: false, message: errorMessage(error), ts: Date.now() };
  }
  if (result.ok) {
    redirect(`/${locale}/admin/team?deleted=1`);
  }
  return state(result);
}

export async function reorderTeamMembersAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => {
    const ids = Array.isArray(input.ids) ? input.ids : input.ids ? [input.ids] : [];
    return reorderTeamMembers(actor, { ids });
  });
}

// ─── Departments ─────────────────────────────────────────────────────────────

export async function createTeamDepartmentAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => createTeamDepartment(actor, input));
}

export async function updateTeamDepartmentAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.manage", formData, (actor, input) => updateTeamDepartment(actor, id, input));
}

export async function deleteTeamDepartmentAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => deleteTeamDepartment(actor, input));
}

// ─── Skills ──────────────────────────────────────────────────────────────────

export async function createTeamSkillAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => createTeamSkill(actor, input));
}

export async function updateTeamSkillAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.manage", formData, (actor, input) => updateTeamSkill(actor, id, input));
}

export async function deleteTeamSkillAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.manage", formData, (actor) => deleteTeamSkill(actor, id));
}

export async function addTeamMemberSkillAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => addTeamMemberSkill(actor, input));
}

export async function updateTeamMemberSkillAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => updateTeamMemberSkill(actor, input));
}

export async function removeTeamMemberSkillAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => removeTeamMemberSkill(actor, input));
}

// ─── Experience ──────────────────────────────────────────────────────────────

export async function createTeamExperienceAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => createTeamExperience(actor, input));
}

export async function updateTeamExperienceAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.manage", formData, (actor, input) => updateTeamExperience(actor, id, input));
}

export async function deleteTeamExperienceAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => deleteTeamExperience(actor, input));
}

// ─── Education ───────────────────────────────────────────────────────────────

export async function createTeamEducationAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => createTeamEducation(actor, input));
}

export async function updateTeamEducationAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.manage", formData, (actor, input) => updateTeamEducation(actor, id, input));
}

export async function deleteTeamEducationAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => deleteTeamEducation(actor, input));
}

// ─── Certifications ──────────────────────────────────────────────────────────

export async function createTeamCertificationAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => createTeamCertification(actor, input));
}

export async function updateTeamCertificationAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.manage", formData, (actor, input) => updateTeamCertification(actor, id, input));
}

export async function deleteTeamCertificationAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => deleteTeamCertification(actor, input));
}

// ─── Portfolio ───────────────────────────────────────────────────────────────

export async function createTeamPortfolioItemAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => createTeamPortfolioItem(actor, input));
}

export async function updateTeamPortfolioItemAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.manage", formData, (actor, input) => updateTeamPortfolioItem(actor, id, input));
}

export async function deleteTeamPortfolioItemAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => deleteTeamPortfolioItem(actor, input));
}

// ─── Social links ────────────────────────────────────────────────────────────

export async function createTeamSocialLinkAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => createTeamSocialLink(actor, input));
}

export async function updateTeamSocialLinkAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const id = String(formData.get("id") || "");
  return execute("team.manage", formData, (actor, input) => updateTeamSocialLink(actor, id, input));
}

export async function deleteTeamSocialLinkAction(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  return execute("team.manage", formData, (actor, input) => deleteTeamSocialLink(actor, input));
}
