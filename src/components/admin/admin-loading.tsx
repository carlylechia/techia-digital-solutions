import { ProfessionalLoader } from "@/components/ui/professional-loader";
import { cn } from "@/lib/utils";

/**
 * Skeleton + loader screen shared by admin subroutes while server data loads.
 * Mirrors the rounded, glassy admin surfaces so navigation feels instant.
 */
export function AdminLoadingScreen({
  label,
  description,
  className,
  variant = "subpage",
}: {
  label: string;
  description?: string;
  className?: string;
  variant?: "subpage" | "table" | "minimal";
}) {
  if (variant === "minimal") {
    return (
      <main className={cn("grid min-h-dvh place-items-center bg-background px-4 pb-28 pt-10 text-primary", className)}>
        <ProfessionalLoader label={label} description={description} size="lg" />
      </main>
    );
  }

  return (
    <main className={cn("relative min-h-dvh overflow-hidden bg-background px-3 pb-28 pt-5 text-primary sm:px-5 sm:pt-8 lg:px-8", className)}>
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute -left-24 top-0 size-72 rounded-full bg-accent-2/10 blur-3xl" />
        <div className="absolute right-0 top-24 size-80 rounded-full bg-accent-3/8 blur-3xl" />
      </div>

      <div className="mx-auto grid w-full max-w-[88rem] gap-5">
        <div className="admin-skeleton h-24 rounded-[1.75rem] border border-border/70 sm:h-28" aria-hidden="true" />

        <div className="flex justify-center py-2">
          <ProfessionalLoader label={label} description={description} size="md" />
        </div>

        {variant === "table" ? (
          <div className="grid gap-2 rounded-2xl border border-border/70 bg-surface/60 p-3" aria-hidden="true">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="admin-skeleton h-11 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="admin-skeleton h-24 rounded-2xl border border-border/70" />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
