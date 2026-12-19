import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ADMIN_PERMISSION_GROUPS,
  ADMIN_PERMISSION_LABELS,
  ADMIN_PERMISSIONS,
  AI_SECTION_PERMISSIONS,
  BLOG_EDITOR_PERMISSIONS,
  BLOG_WRITER_PERMISSIONS,
  DEFAULT_ADMIN_ROLES,
  hasPermission,
  normalizePermissions,
  type AdminPermission,
} from "@/lib/admin/permissions";

describe("admin permission catalog", () => {
  it("places every known permission in exactly one checklist group", () => {
    const grouped = ADMIN_PERMISSION_GROUPS.flatMap((group) => group.permissions);
    expect(new Set(grouped).size).toBe(grouped.length);
    expect([...grouped].sort()).toEqual([...ADMIN_PERMISSIONS].sort());
  });

  it("provides a label and group description for every permission", () => {
    for (const permission of ADMIN_PERMISSIONS) {
      expect(ADMIN_PERMISSION_LABELS[permission]).toBeTruthy();
    }
    for (const group of ADMIN_PERMISSION_GROUPS) {
      expect(group.label).toBeTruthy();
      expect(group.description).toBeTruthy();
    }
  });

  it("exposes granular workspace areas including AI dashboards", () => {
    const all = new Set<string>(ADMIN_PERMISSIONS);
    for (const permission of [
      "crm.manage",
      "bonus_claims.manage",
      "academy.catalog.manage",
      "academy.orders.view",
      "academy.orders.manage",
      ...AI_SECTION_PERMISSIONS,
    ]) {
      expect(all.has(permission)).toBe(true);
    }
    const aiGroup = ADMIN_PERMISSION_GROUPS.find((group) => group.id === "ai");
    expect(aiGroup?.permissions).toEqual(AI_SECTION_PERMISSIONS);
  });

  it("filters unknown permissions and removes duplicates", () => {
    expect(
      normalizePermissions([
        "dashboard.view",
        "dashboard.view",
        "legacy.unknown" as AdminPermission,
        "ai.leads.view",
      ]),
    ).toEqual(["dashboard.view", "ai.leads.view"]);
    expect(hasPermission(["crm.manage"], "crm.manage")).toBe(true);
    expect(hasPermission(["requests.manage"], "crm.manage")).toBe(false);
  });
});

describe("default admin roles", () => {
  it("keeps AI dashboard access for every existing role by default", () => {
    for (const role of DEFAULT_ADMIN_ROLES) {
      for (const permission of AI_SECTION_PERMISSIONS) {
        expect(role.permissions).toContain(permission);
      }
    }
  });

  it("grants super admin every permission including the new workspace split", () => {
    const superAdmin = DEFAULT_ADMIN_ROLES.find((role) => role.name === "super_admin");
    expect(superAdmin?.permissions).toEqual(expect.arrayContaining([...ADMIN_PERMISSIONS]));
  });

  it("gives operational roles independent CRM and bonus claims rights", () => {
    for (const name of ["operations_manager", "sales_manager"]) {
      const role = DEFAULT_ADMIN_ROLES.find((entry) => entry.name === name);
      expect(role?.permissions).toEqual(
        expect.arrayContaining(["requests.manage", "crm.manage", "bonus_claims.manage"]),
      );
    }
  });

  it("keeps writer and editor blog presets unaffected", () => {
    expect(BLOG_WRITER_PERMISSIONS).not.toContain("crm.manage");
    expect(BLOG_EDITOR_PERMISSIONS).not.toContain("crm.manage");
    const writer = DEFAULT_ADMIN_ROLES.find((role) => role.name === "writer");
    expect(writer?.permissions).toEqual(
      expect.arrayContaining([...BLOG_WRITER_PERMISSIONS, ...AI_SECTION_PERMISSIONS]),
    );
  });
});

describe("admin profiles migration", () => {
  it("backfills AI permissions and splits CRM / bonus claims for existing roles", () => {
    const sql = readFileSync(
      path.resolve("prisma/migrations/20261219100000_admin_profiles_and_permissions/migration.sql"),
      "utf8",
    );
    expect(sql).toContain('ADD COLUMN "passwordChangedAt"');
    expect(sql).toContain('ADD COLUMN "avatarUrl"');
    expect(sql).toContain("'ai.conversations.view'");
    expect(sql).toContain("'crm.manage', 'bonus_claims.manage'");
    expect(sql).toContain("WHEN 'requests.manage' = ANY(\"permissions\")");
  });
});
