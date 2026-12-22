export type TeamActionState = {
  ok: boolean;
  message: string;
  ts: number;
} | null;

export type TeamAdminTab =
  | "basic"
  | "bio"
  | "skills"
  | "experience"
  | "education"
  | "portfolio"
  | "social"
  | "seo";

export const TEAM_ADMIN_TABS: Array<{ id: TeamAdminTab; label: string }> = [
  { id: "basic", label: "Profile" },
  { id: "bio", label: "Biography" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "portfolio", label: "Portfolio" },
  { id: "social", label: "Social links" },
  { id: "seo", label: "SEO" },
];

export function isTeamAdminTab(value: string | undefined): value is TeamAdminTab {
  return TEAM_ADMIN_TABS.some((tab) => tab.id === value);
}
