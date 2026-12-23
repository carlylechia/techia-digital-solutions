import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import type { Locale } from "@/content/site";
import { authOptions } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { requireAdmin, type AdminSessionUser } from "@/lib/admin/session";
import type { AdminPermission } from "@/lib/admin/permissions";

export type EngagementAdminGuard =
  | { kind: "login" }
  | { kind: "no-db" }
  | {
      kind: "ok";
      prisma: NonNullable<ReturnType<typeof getPrisma>>;
      user: AdminSessionUser;
    };

/**
 * Shared server-side guard for the engagement admin pages. It mirrors the
 * existing admin pages: unauthenticated visitors see the login form, forbidden
 * admins are redirected to /admin, and the permission is always enforced
 * server-side (never only by hiding UI).
 */
export async function guardEngagementAdmin(
  permission: AdminPermission,
  locale: Locale,
): Promise<EngagementAdminGuard> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return { kind: "login" };

  let user: AdminSessionUser;
  try {
    user = await requireAdmin(permission);
  } catch {
    redirect(`/${locale}/admin`);
  }

  const prisma = getPrisma();
  if (!prisma) return { kind: "no-db" };
  return { kind: "ok", prisma, user };
}
