import type { Locale } from "@/content/site";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { Logo } from "@/components/brand/Logo";

export function EngagementLoginShell({ locale }: { locale: Locale }) {
  return (
    <main className="min-h-dvh bg-background px-3 py-8 text-primary sm:px-4 sm:py-12">
      <section className="mx-auto mb-8 max-w-3xl text-center">
        <div className="mb-6 flex justify-center sm:mb-8">
          <Logo locale={locale} variant="horizontal" size="md" theme="auto" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Secure admin
        </p>
        <h1 className="mt-4 text-3xl font-semibold sm:text-4xl md:text-6xl">
          Website Engagement
        </h1>
        <p className="mt-4 text-sm text-muted sm:text-base">
          Sign in to manage welcome prompts, exit intent, contextual prompts and
          active directives.
        </p>
      </section>
      <AdminLoginForm locale={locale} />
    </main>
  );
}

export function EngagementDatabaseNotice() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4 text-primary">
      <section className="max-w-xl rounded-lg border border-border bg-surface p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Database unavailable
        </p>
        <h1 className="mt-3 text-3xl font-semibold">
          Website Engagement cannot load yet.
        </h1>
        <p className="mt-3 text-muted">
          Set DATABASE_URL and run the latest Prisma migrations to enable this
          workspace.
        </p>
      </section>
    </main>
  );
}

export function EngagementSchemaNotice() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4 text-primary">
      <section className="max-w-xl rounded-lg border border-border bg-surface p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Engagement data unavailable
        </p>
        <h1 className="mt-3 text-3xl font-semibold">
          Run the engagement migration.
        </h1>
        <p className="mt-3 text-muted">
          The engagement tables are missing from this database. Apply the
          pending Prisma migration (<code>pnpm prisma migrate deploy</code>), then
          reload this page.
        </p>
      </section>
    </main>
  );
}
