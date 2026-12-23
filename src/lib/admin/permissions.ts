export const ADMIN_PERMISSIONS = [
  "dashboard.view",
  "roles.manage",
  "admins.manage",
  "clients.manage",
  "projects.manage",
  "content.manage",
  "processes.manage",
  "requests.manage",
  "crm.manage",
  "bonus_claims.manage",
  "settings.manage",
  "audit.view",
  "blog.dashboard.view",
  "blog.posts.create",
  "blog.posts.edit.own",
  "blog.posts.submit.own",
  "blog.media.upload",
  "blog.profile.edit.own",
  "blog.posts.manage",
  "blog.posts.publish",
  "blog.writers.manage",
  "blog.categories.manage",
  "blog.media.manage",
  "blog.audit.view",
  "outreach.view",
  "outreach.manage",
  "outreach.send",
  "team.view",
  "team.manage",
  "team.publish",
  "academy.catalog.manage",
  "academy.orders.view",
  "academy.orders.manage",
  "ai.conversations.view",
  "ai.leads.view",
  "ai.usage.view",
  "engagement.view",
  "engagement.manage",
  "engagement.analytics.view"
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

/**
 * SME Outreach Engine permissions. `view` reads the console, `manage` changes
 * campaigns/prospects/messages, and `send` is the only permission that can arm a
 * real send. Sales roles get view and manage so they can work the pipeline, while
 * the ability to send stays with a smaller set.
 */
export const OUTREACH_PERMISSIONS: AdminPermission[] = ["outreach.view", "outreach.manage", "outreach.send"];

/**
 * AI dashboard permissions. Every section is independently assignable so a role
 * can be limited to the AI surface it actually needs (conversations, captured
 * leads, or usage/cost analytics).
 */
export const AI_SECTION_PERMISSIONS: AdminPermission[] = [
  "ai.conversations.view",
  "ai.leads.view",
  "ai.usage.view"
];

/**
 * Website engagement permissions. Campaign management stays separate from
 * analytics visibility so a role can review performance without changing live
 * public prompts.
 */
export const ENGAGEMENT_PERMISSIONS: AdminPermission[] = [
  "engagement.view",
  "engagement.manage",
  "engagement.analytics.view"
];

export const ADMIN_PERMISSION_LABELS: Record<AdminPermission, string> = {
  "dashboard.view": "Dashboard & command center",
  "roles.manage": "Manage roles & permissions",
  "admins.manage": "Manage admin users",
  "clients.manage": "Clients & accounts",
  "projects.manage": "Projects & delivery",
  "content.manage": "Managed content, homepage & navigation",
  "processes.manage": "Workflow boards & tasks",
  "requests.manage": "Requests & lead pipeline",
  "crm.manage": "CRM contacts & conversations",
  "bonus_claims.manage": "Academy bonus claims",
  "settings.manage": "Workspace settings",
  "audit.view": "Audit history",
  "blog.dashboard.view": "Blog dashboard",
  "blog.posts.create": "Create blog posts",
  "blog.posts.edit.own": "Edit own blog posts",
  "blog.posts.submit.own": "Submit own blog posts",
  "blog.media.upload": "Upload blog media",
  "blog.profile.edit.own": "Edit own author profile",
  "blog.posts.manage": "Manage all blog posts",
  "blog.posts.publish": "Publish blog posts",
  "blog.writers.manage": "Manage blog writers",
  "blog.categories.manage": "Manage blog categories",
  "blog.media.manage": "Manage blog media",
  "blog.audit.view": "View blog audit history",
  "outreach.view": "View outreach engine",
  "outreach.manage": "Manage outreach campaigns",
  "outreach.send": "Send outreach email",
  "team.view": "View team & professionals workspace",
  "team.manage": "Manage professional profiles, departments and skills",
  "team.publish": "Publish, unpublish and archive professional profiles",
  "academy.catalog.manage": "Manage academy catalog",
  "academy.orders.view": "View academy orders",
  "academy.orders.manage": "Manage academy orders",
  "ai.conversations.view": "AI Conversations dashboard",
  "ai.leads.view": "AI Leads dashboard",
  "ai.usage.view": "AI Usage & cost dashboard",
  "engagement.view": "Website engagement workspace",
  "engagement.manage": "Manage engagement campaigns",
  "engagement.analytics.view": "Engagement analytics dashboard"
};

export type AdminPermissionGroup = {
  id: string;
  label: string;
  description: string;
  permissions: AdminPermission[];
};

/**
 * Grouped permission checklist used by the role editor. Every known permission
 * must appear in exactly one group (enforced by tests) so the checklist never
 * silently omits part of the workspace.
 */
export const ADMIN_PERMISSION_GROUPS: AdminPermissionGroup[] = [
  {
    id: "operations",
    label: "Operations workspace",
    description: "Everyday command center, clients, projects, requests, workflow boards and content.",
    permissions: [
      "dashboard.view",
      "clients.manage",
      "projects.manage",
      "requests.manage",
      "crm.manage",
      "processes.manage",
      "content.manage",
      "bonus_claims.manage",
      "settings.manage"
    ]
  },
  {
    id: "ai",
    label: "AI dashboards",
    description: "Control who can open the AI Conversations, AI Leads, and AI Usage sections.",
    permissions: ["ai.conversations.view", "ai.leads.view", "ai.usage.view"]
  },
  {
    id: "engagement",
    label: "Website engagement",
    description: "Configure welcome, exit-intent, contextual prompts and active directives, and view engagement analytics.",
    permissions: ["engagement.view", "engagement.manage", "engagement.analytics.view"]
  },
  {
    id: "team",
    label: "Team & professionals",
    description: "View the professional directory workspace, edit profiles and control public publishing.",
    permissions: ["team.view", "team.manage", "team.publish"]
  },
  {
    id: "academy",
    label: "Academy",
    description: "Catalog management and buyer order visibility.",
    permissions: ["academy.catalog.manage", "academy.orders.view", "academy.orders.manage"]
  },
  {
    id: "outreach",
    label: "SME outreach",
    description: "Access the outreach console, edit campaigns and prospects, and arm real sends.",
    permissions: ["outreach.view", "outreach.manage", "outreach.send"]
  },
  {
    id: "editorial",
    label: "Editorial studio",
    description: "Blog dashboard, authoring, publishing, writers, media and editorial audit.",
    permissions: [
      "blog.dashboard.view",
      "blog.posts.create",
      "blog.posts.edit.own",
      "blog.posts.submit.own",
      "blog.media.upload",
      "blog.profile.edit.own",
      "blog.posts.manage",
      "blog.posts.publish",
      "blog.writers.manage",
      "blog.categories.manage",
      "blog.media.manage",
      "blog.audit.view"
    ]
  },
  {
    id: "governance",
    label: "Governance & security",
    description: "Admin accounts, role hierarchy and the workspace audit trail.",
    permissions: ["admins.manage", "roles.manage", "audit.view"]
  }
];

export type AdminRoleSeed = {
  name: string;
  label: string;
  description: string;
  level: number;
  permissions: AdminPermission[];
};

export const BLOG_WRITER_PERMISSIONS: AdminPermission[] = [
  "blog.dashboard.view",
  "blog.posts.create",
  "blog.posts.edit.own",
  "blog.posts.submit.own",
  "blog.media.upload",
  "blog.profile.edit.own"
];

export const BLOG_EDITOR_PERMISSIONS: AdminPermission[] = [
  "blog.dashboard.view",
  "blog.posts.create",
  "blog.posts.manage",
  "blog.posts.publish",
  "blog.categories.manage",
  "blog.media.upload",
  "blog.media.manage",
  "blog.audit.view"
];

export const DEFAULT_ADMIN_ROLES: AdminRoleSeed[] = [
  {
    name: "super_admin",
    label: "Super Admin",
    description: "Full ownership of admins, roles, clients, content, editorial publishing, processes, requests, settings, and audit history.",
    level: 100,
    permissions: [...ADMIN_PERMISSIONS]
  },
  {
    name: "admin",
    label: "Admin",
    description: "Runs the business workspace and can manage editorial publishing and lower-level operational roles.",
    level: 70,
    permissions: ADMIN_PERMISSIONS.filter((permission) => permission !== "settings.manage")
  },
  {
    name: "operations_manager",
    label: "Operations Manager",
    description: "Manages clients, projects, delivery boards, inbound requests, CRM and buyer bonus claims.",
    level: 55,
    permissions: [
      "dashboard.view",
      "clients.manage",
      "projects.manage",
      "processes.manage",
      "requests.manage",
      "crm.manage",
      "bonus_claims.manage",
      "outreach.view",
      "outreach.manage",
      "team.view",
      ...AI_SECTION_PERMISSIONS,
      ...ENGAGEMENT_PERMISSIONS
    ]
  },
  {
    name: "content_manager",
    label: "Content Manager",
    description: "Manages public content, editorial review, publishing, categories, and media without access to writer accounts.",
    level: 45,
    permissions: [
      "dashboard.view",
      "content.manage",
      ...BLOG_WRITER_PERMISSIONS,
      "blog.posts.manage",
      "blog.posts.publish",
      "blog.categories.manage",
      "blog.media.manage",
      "blog.audit.view",
      "academy.catalog.manage",
      "team.view",
      "team.manage",
      "team.publish",
      ...AI_SECTION_PERMISSIONS,
      "engagement.view",
      "engagement.manage",
      "engagement.analytics.view"
    ]
  },
  {
    name: "sales_manager",
    label: "Sales Manager",
    description: "Manages leads, client records, CRM conversations, buyer claims and project opportunities.",
    level: 45,
    permissions: [
      "dashboard.view",
      "clients.manage",
      "projects.manage",
      "requests.manage",
      "crm.manage",
      "bonus_claims.manage",
      "outreach.view",
      "outreach.manage",
      "academy.orders.view",
      "team.view",
      ...AI_SECTION_PERMISSIONS,
      "engagement.view",
      "engagement.manage",
      "engagement.analytics.view"
    ]
  },
  {
    name: "editor",
    label: "Blog Editor",
    description: "Reviews and manages all blog posts, taxonomy, media, and editorial audit history without access to business operations.",
    level: 40,
    permissions: [...BLOG_EDITOR_PERMISSIONS, ...AI_SECTION_PERMISSIONS]
  },
  {
    name: "writer",
    label: "Writer",
    description: "Creates and manages only their own drafts, media, author profile, and review submissions.",
    level: 20,
    permissions: [...BLOG_WRITER_PERMISSIONS, ...AI_SECTION_PERMISSIONS]
  },
  {
    name: "viewer",
    label: "Viewer",
    description: "Read-only access for reporting and leadership visibility.",
    level: 10,
    permissions: ["dashboard.view", "audit.view", "team.view", ...AI_SECTION_PERMISSIONS, "engagement.view", "engagement.analytics.view"]
  }
];

export function normalizePermissions(permissions: string[] | null | undefined): AdminPermission[] {
  const allowed = new Set<string>(ADMIN_PERMISSIONS);
  return [...new Set((permissions || []).filter((permission) => allowed.has(permission)))] as AdminPermission[];
}

export function hasPermission(permissions: string[] | null | undefined, permission: AdminPermission) {
  return normalizePermissions(permissions).includes(permission);
}
