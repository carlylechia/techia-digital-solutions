import { hasPermission, type AdminPermission } from "@/lib/admin/permissions";
import { TEAM_SLUG_PATTERN } from "./constants";

export type TeamActor = {
  id: string;
  roleLevel: number;
  permissions: string[];
  email?: string | null;
  name?: string | null;
};

export class TeamAuthorizationError extends Error {
  constructor(message = "You do not have permission to perform this action.") {
    super(message);
    this.name = "TeamAuthorizationError";
  }
}

export class TeamOperationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TeamOperationError";
  }
}

export type TeamPermission = Extract<AdminPermission, "team.view" | "team.manage" | "team.publish">;

export function canViewTeam(actor: TeamActor | null | undefined) {
  return Boolean(actor && hasPermission(actor.permissions, "team.view"));
}

export function canManageTeam(actor: TeamActor | null | undefined) {
  return Boolean(actor && hasPermission(actor.permissions, "team.manage"));
}

export function canPublishTeam(actor: TeamActor | null | undefined) {
  return Boolean(actor && hasPermission(actor.permissions, "team.publish"));
}

/**
 * Permanent deletion is deliberately narrower than archiving: only a super
 * administrator (role level 100) who also holds team.publish may hard-delete,
 * and only an already archived profile.
 */
export function canHardDeleteTeam(actor: TeamActor | null | undefined) {
  return Boolean(actor && actor.roleLevel >= 100 && canPublishTeam(actor));
}

export function assertTeamPermission(
  actor: TeamActor | null | undefined,
  permission: TeamPermission,
) {
  if (!actor) throw new TeamAuthorizationError("Sign in again to manage the team directory.");
  if (!hasPermission(actor.permissions, permission)) {
    const label =
      permission === "team.publish"
        ? "publish, unpublish or archive professional profiles"
        : permission === "team.manage"
          ? "manage professional profiles"
          : "view the team directory";
    throw new TeamAuthorizationError(`You do not have permission to ${label}.`);
  }
  return actor;
}

export function isPublicTeamVisibility(row: {
  status?: string | null;
  isPublished?: boolean | null;
  archivedAt?: Date | null;
}) {
  return row.status === "PUBLISHED" && row.isPublished === true && !row.archivedAt;
}

export type TeamPublishReadinessInput = {
  slug?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  displayName?: string | null;
  professionalTitleEn?: string | null;
  shortBioEn?: string | null;
  archivedAt?: Date | null;
};

export type TeamPublishReadiness = {
  ready: boolean;
  issues: string[];
};

/**
 * Server-side gate for publishing. The public profile needs a real name,
 * title, slug and a short bio in the default language; nothing is fabricated
 * when a field is empty.
 */
export function getTeamPublishReadiness(member: TeamPublishReadinessInput): TeamPublishReadiness {
  const issues: string[] = [];
  if (member.archivedAt) {
    issues.push("Restore the archived profile before publishing it.");
  }
  if (!member.firstName?.trim()) issues.push("First name is required.");
  if (!member.lastName?.trim()) issues.push("Last name is required.");
  if (!member.displayName?.trim()) issues.push("Display name is required.");
  if (!member.professionalTitleEn?.trim()) issues.push("Professional title (EN) is required.");
  if ((member.shortBioEn || "").trim().length < 20) {
    issues.push("Short bio (EN) must be at least 20 characters.");
  }
  if (!member.slug || !TEAM_SLUG_PATTERN.test(member.slug)) {
    issues.push("A valid URL slug is required.");
  }
  return { ready: issues.length === 0, issues };
}
