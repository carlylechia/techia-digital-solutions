import Link from "next/link";
import { ArrowRight, MapPin, Sparkles, Star } from "lucide-react";
import type { Locale } from "@/content/site";
import { teamCopy } from "@/lib/team/copy";
import { getTeamMemberPath } from "@/lib/team/constants";
import { highlightSkills, type PublicTeamCard } from "@/lib/team/localize";
import { TeamImage } from "./team-image";

export function TeamMemberCard({
  locale,
  member,
  priority = false,
  compact = false,
}: {
  locale: Locale;
  member: PublicTeamCard;
  priority?: boolean;
  compact?: boolean;
}) {
  const copy = teamCopy[locale];
  const skills = highlightSkills(member.skills, 3);
  const href = getTeamMemberPath(locale, member.slug);

  return (
    <article className="premium-card group flex h-full flex-col overflow-hidden">
      <Link href={href} className="relative block aspect-[4/3] overflow-hidden bg-surface-strong" tabIndex={-1} aria-hidden="true">
        {member.profileImageUrl ? (
          <TeamImage
            src={member.profileImageUrl}
            alt={member.profileImageAlt}
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            priority={priority}
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_30%_20%,rgba(34,211,238,0.22),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(251,113,133,0.16),transparent_50%)]">
            <span className="text-4xl font-semibold text-primary/80">
              {member.displayName
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join("")}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" aria-hidden="true" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {member.isFounder ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-slate-950/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-accent backdrop-blur">
              <Sparkles className="size-3" /> {copy.directory.founderBadge}
            </span>
          ) : null}
          {member.isFeatured ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-slate-950/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-200 backdrop-blur">
              <Star className="size-3" /> {copy.directory.featuredBadge}
            </span>
          ) : null}
        </div>
        {member.department ? (
          <span className="absolute bottom-3 left-3 rounded-full border border-white/15 bg-slate-950/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/90 backdrop-blur">
            {member.department.name}
          </span>
        ) : null}
      </Link>

      <div className={`flex flex-1 flex-col ${compact ? "p-4" : "p-5"}`}>
        <h3 className="text-lg font-semibold leading-snug text-primary">
          <Link href={href} className="transition hover:text-accent">
            {member.displayName}
          </Link>
        </h3>
        <p className="mt-1 text-sm font-medium text-accent-2">{member.professionalTitle}</p>
        {!compact ? (
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted">{member.shortBio}</p>
        ) : null}

        {skills.length ? (
          <div className="mt-4 flex flex-wrap gap-1.5" aria-label={copy.card.skillsLabel}>
            {skills.map((skill) => (
              <span
                key={skill.slug}
                className="rounded-full border border-border/70 bg-surface-strong/60 px-2.5 py-1 text-[11px] font-medium text-muted"
              >
                {skill.name}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-xs text-muted">{copy.card.noSkills}</p>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">
          {member.availability ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-500 dark:text-emerald-300">
              <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              {member.availability}
            </span>
          ) : (
            <span />
          )}
          <Link
            href={href}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent transition group-hover:gap-2.5"
          >
            {copy.directory.viewProfile}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function TeamMemberCardSkeleton() {
  return (
    <div className="premium-card flex h-full flex-col overflow-hidden" aria-hidden="true">
      <div className="aspect-[4/3] bg-surface-strong" />
      <div className="grid gap-2 p-5">
        <div className="h-5 w-2/3 rounded bg-surface-strong" />
        <div className="h-4 w-1/2 rounded bg-surface-strong" />
        <div className="mt-2 h-12 rounded bg-surface-strong" />
      </div>
    </div>
  );
}

export function TeamLocationBadge({ location }: { location: string | null }) {
  if (!location) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
      <MapPin className="size-3.5 text-accent" aria-hidden="true" />
      {location}
    </span>
  );
}
