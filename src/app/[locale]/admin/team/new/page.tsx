import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, UserPlus } from "lucide-react";
import { isLocale } from "@/content/site";
import { hasPermission } from "@/lib/admin/permissions";
import { getAdminSessionUser } from "@/lib/admin/session";
import { listTeamDepartmentsAdmin } from "@/lib/team/admin-data";
import { TeamMemberBasicForm } from "@/components/admin/team/TeamMemberBasicForm";
import { createTeamMemberAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewTeamMemberPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale;

  const actor = await getAdminSessionUser();
  if (!actor) redirect(`/${locale}/admin`);
  if (!hasPermission(actor.permissions, "team.manage")) redirect(`/${locale}/admin/team`);

  const departments = await listTeamDepartmentsAdmin();

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/${locale}/admin/team`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-primary"
          >
            <ArrowLeft className="size-3.5" /> Back to professionals
          </Link>
          <h2 className="mt-2 flex items-center gap-2 text-xl font-semibold text-primary">
            <UserPlus className="size-5 text-accent" /> New professional profile
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Start with the core identity and classification. The profile is created as a draft and stays private until
            you add a biography and publish it.
          </p>
        </div>
      </div>

      <TeamMemberBasicForm
        locale={locale}
        mode="create"
        departments={departments}
        action={createTeamMemberAction}
      />
    </div>
  );
}
