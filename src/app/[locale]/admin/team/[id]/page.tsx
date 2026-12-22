import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  Eye,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { isLocale, type Locale } from "@/content/site";
import { hasPermission } from "@/lib/admin/permissions";
import { getAdminSessionUser } from "@/lib/admin/session";
import { getTeamMemberAdminDetail } from "@/lib/team/admin-data";
import { canHardDeleteTeam } from "@/lib/team/authorization";
import {
  TEAM_PUBLICATION_LABELS,
  TEAM_RELATIONSHIP_LABELS,
  type TeamPublicationStatusValue,
  type TeamRelationshipTypeValue,
} from "@/lib/team/constants";
import { TEAM_ADMIN_TABS, isTeamAdminTab } from "@/lib/team/types";
import { TeamMemberBasicForm } from "@/components/admin/team/TeamMemberBasicForm";
import { TeamMemberBioForm, TeamMemberSeoForm } from "@/components/admin/team/TeamMemberTextForms";
import { TeamMemberStatusPanel } from "@/components/admin/team/TeamMemberStatusPanel";
import { TeamMemberSkillsTab } from "@/components/admin/team/TeamMemberSkillsTab";
import { TeamMemberExperienceTab } from "@/components/admin/team/TeamMemberExperienceTab";
import { TeamMemberEducationTab } from "@/components/admin/team/TeamMemberEducationTab";
import { TeamMemberPortfolioTab } from "@/components/admin/team/TeamMemberPortfolioTab";
import { TeamMemberSocialTab } from "@/components/admin/team/TeamMemberSocialTab";
import {
  updateTeamMemberBasicAction,
  updateTeamMemberBioAction,
  updateTeamMemberSeoAction,
} from "../actions";

export const dynamic = "force-dynamic";

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

function statusTone(status: string) {
  if (status === "PUBLISHED") return "border-emerald-500/25 bg-emerald-500/10 text-emerald-300";
  if (status === "ARCHIVED") return "border-slate-500/30 bg-slate-500/10 text-slate-300";
  return "border-amber-500/25 bg-amber-500/10 text-amber-300";
}

function ReadOnlyField({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="rounded-xl border border-border/70 bg-background/60 p-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-primary">{value?.trim() || "—"}</p>
    </div>
  );
}

export default async function TeamMemberAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: rawLocale, id } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const query = await searchParams;

  const actor = await getAdminSessionUser();
  if (!actor) redirect(`/${locale}/admin`);
  if (!hasPermission(actor.permissions, "team.view")) redirect(`/${locale}/admin`);

  const detail = await getTeamMemberAdminDetail(id);
  if (!detail) notFound();

  const { member, departments, skills, caseStudies } = detail;
  const canManage = hasPermission(actor.permissions, "team.manage");
  const canPublish = hasPermission(actor.permissions, "team.publish");
  const canHardDelete = canHardDeleteTeam({
    id: actor.id,
    roleLevel: actor.roleLevel,
    permissions: actor.permissions,
  });

  const tabValue = firstValue(query.tab);
  const activeTab = isTeamAdminTab(tabValue) ? tabValue : "basic";
  const created = firstValue(query.created) === "1";
  const statusLabel = TEAM_PUBLICATION_LABELS[member.status as TeamPublicationStatusValue] || member.status;
  const isPublic = member.status === "PUBLISHED" && member.isPublished && !member.archivedAt;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${locale}/admin/team`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-primary"
        >
          <ArrowLeft className="size-3.5" /> Back to professionals
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/${locale}/admin/team/${member.id}/preview`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition hover:border-accent/40 hover:text-primary"
          >
            <Eye className="size-3.5" /> Preview profile
          </Link>
          {isPublic ? (
            <Link
              href={`/${locale}/team/${member.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <ExternalLink className="size-3.5" /> Public page
            </Link>
          ) : null}
        </div>
      </div>

      {created ? (
        <div role="status" className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">
          Draft profile created. Add a short biography (at least 20 characters) and review the other tabs before
          publishing.
        </div>
      ) : null}

      <div className="rounded-2xl border border-border/70 bg-surface/50 p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-4">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl border border-border bg-surface-strong">
            {member.profileImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={member.profileImageUrl} alt={member.displayName} className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full w-full place-items-center text-base font-semibold text-muted">
                {member.displayName.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold text-primary">{member.displayName}</h2>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusTone(member.status)}`}>
                {statusLabel}
              </span>
              {member.isFounder ? (
                <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent">
                  Founder
                </span>
              ) : null}
              {member.isFeatured ? (
                <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                  Featured
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-muted">{member.professionalTitleEn}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <span className="break-all font-mono">/{member.slug}</span>
              <span>· {member.department ? `${member.department.nameEn} / ${member.department.nameFr}` : "No department"}</span>
              <span>· {TEAM_RELATIONSHIP_LABELS[member.relationshipType as TeamRelationshipTypeValue] || member.relationshipType}</span>
              <span>· {member._count.inquiries} attributed inquiries</span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Created {new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(member.createdAt)}
              {" · "}Updated {new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(member.updatedAt)}
            </p>
          </div>
        </div>
      </div>

      <TeamMemberStatusPanel
        locale={locale}
        member={{
          id: member.id,
          slug: member.slug,
          displayName: member.displayName,
          firstName: member.firstName,
          lastName: member.lastName,
          professionalTitleEn: member.professionalTitleEn,
          shortBioEn: member.shortBioEn,
          status: member.status,
          isPublished: member.isPublished,
          archivedAt: member.archivedAt,
          publishedAt: member.publishedAt,
        }}
        canPublish={canPublish}
        canHardDelete={canHardDelete}
      />

      {!canManage ? (
        <div className="flex items-start gap-2 rounded-2xl border border-border/70 bg-surface/40 px-4 py-3 text-xs text-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent" />
          You have read-only access to this profile. Ask an administrator with the team management permission to make
          changes.
        </div>
      ) : null}

      <nav aria-label="Profile editor tabs" className="admin-scroll flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-border/60 bg-surface/50 p-1.5">
        {TEAM_ADMIN_TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <Link
              key={tab.id}
              href={`/${locale}/admin/team/${member.id}?tab=${tab.id}`}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-accent/15 text-accent"
                  : "text-muted hover:bg-background/70 hover:text-primary"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {activeTab === "basic" ? (
        canManage ? (
          <TeamMemberBasicForm
            locale={locale}
            mode="edit"
            member={member}
            departments={departments}
            action={updateTeamMemberBasicAction}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <ReadOnlyField label="First name" value={member.firstName} />
            <ReadOnlyField label="Last name" value={member.lastName} />
            <ReadOnlyField label="Display name" value={member.displayName} />
            <ReadOnlyField label="Slug" value={member.slug} />
            <ReadOnlyField label="Title (EN)" value={member.professionalTitleEn} />
            <ReadOnlyField label="Title (FR)" value={member.professionalTitleFr} />
            <ReadOnlyField label="Department" value={member.department?.nameEn} />
            <ReadOnlyField label="Relationship" value={TEAM_RELATIONSHIP_LABELS[member.relationshipType as TeamRelationshipTypeValue]} />
            <ReadOnlyField label="Availability" value={member.availabilityStatus} />
            <ReadOnlyField label="Location" value={[member.location, member.country].filter(Boolean).join(", ")} />
            <ReadOnlyField label="Years of experience" value={member.yearsOfExperience?.toString()} />
            <ReadOnlyField label="Sort order" value={String(member.sortOrder)} />
          </div>
        )
      ) : null}

      {activeTab === "bio" ? (
        canManage ? (
          <TeamMemberBioForm locale={locale} member={member} action={updateTeamMemberBioAction} />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            <ReadOnlyField label="Short bio (EN)" value={member.shortBioEn} />
            <ReadOnlyField label="Short bio (FR)" value={member.shortBioFr} />
            <ReadOnlyField label="Biography (EN)" value={member.biographyEn} />
            <ReadOnlyField label="Biography (FR)" value={member.biographyFr} />
            <ReadOnlyField label="Philosophy (EN)" value={member.philosophyEn} />
            <ReadOnlyField label="Philosophy (FR)" value={member.philosophyFr} />
          </div>
        )
      ) : null}

      {activeTab === "skills" ? (
        <TeamMemberSkillsTab
          locale={locale}
          memberId={member.id}
          assigned={member.skills}
          allSkills={skills}
          canManage={canManage}
        />
      ) : null}

      {activeTab === "experience" ? (
        <TeamMemberExperienceTab
          locale={locale}
          memberId={member.id}
          experiences={member.experiences}
          canManage={canManage}
        />
      ) : null}

      {activeTab === "education" ? (
        <TeamMemberEducationTab
          locale={locale}
          memberId={member.id}
          educations={member.educations}
          certifications={member.certifications}
          canManage={canManage}
        />
      ) : null}

      {activeTab === "portfolio" ? (
        <TeamMemberPortfolioTab
          locale={locale}
          memberId={member.id}
          items={member.portfolioItems}
          caseStudies={caseStudies}
          canManage={canManage}
        />
      ) : null}

      {activeTab === "social" ? (
        <TeamMemberSocialTab
          locale={locale}
          memberId={member.id}
          links={member.socialLinks}
          canManage={canManage}
        />
      ) : null}

      {activeTab === "seo" ? (
        canManage ? (
          <TeamMemberSeoForm locale={locale} member={member} action={updateTeamMemberSeoAction} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <ReadOnlyField label="SEO title (EN)" value={member.seoTitleEn} />
            <ReadOnlyField label="SEO title (FR)" value={member.seoTitleFr} />
            <ReadOnlyField label="SEO description (EN)" value={member.seoDescriptionEn} />
            <ReadOnlyField label="SEO description (FR)" value={member.seoDescriptionFr} />
          </div>
        )
      ) : null}

      {member.projectAssignments.length ? (
        <div className="rounded-2xl border border-border/70 bg-surface/40 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-primary">
            <TriangleAlert className="size-4 text-accent" /> Project assignments (internal)
          </p>
          <p className="mt-1 text-xs text-muted">Not shown publicly. This forward-compatible link is managed outside this editor.</p>
          <ul className="mt-3 grid gap-1.5 text-xs text-muted">
            {member.projectAssignments.map((assignment) => (
              <li key={assignment.id}>
                {assignment.clientProject?.title || assignment.client?.name || "Unassigned"}
                {assignment.roleEn ? ` · ${assignment.roleEn}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
