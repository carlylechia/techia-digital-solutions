import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpenText,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  Code2,
  ExternalLink,
  Globe,
  GraduationCap,
  Layers,
  Link2,
  MapPin,
  Megaphone,
  Palette,
  PenTool,
  Quote,
  Sparkles,
  Star,
  UsersRound,
  Wrench,
} from "lucide-react";
import { getLocalizedHref, type Locale } from "@/content/site";
import { teamCopy } from "@/lib/team/copy";
import {
  getTeamIndexPath,
  getTeamInquiryHref,
  type TeamSocialPlatformValue,
} from "@/lib/team/constants";
import {
  highlightSkills,
  toParagraphs,
  type PublicTeamCard,
  type PublicTeamMemberProfile,
  type PublicTeamPortfolioItem,
  type PublicTeamSkill,
  type PublicTeamSocialLink,
} from "@/lib/team/localize";
import { cn } from "@/lib/utils";
import { TeamImage } from "./team-image";
import { TeamMemberCard } from "./team-member-card";
import { TeamPortfolioGallery } from "./team-portfolio-gallery";

const SOCIAL_ICONS: Record<TeamSocialPlatformValue, typeof Link2> = {
  LINKEDIN: Briefcase,
  GITHUB: Code2,
  BEHANCE: Palette,
  DRIBBBLE: PenTool,
  WEBSITE: Globe,
  X: Megaphone,
  INSTAGRAM: Sparkles,
  YOUTUBE: Layers,
  MEDIUM: PenTool,
  OTHER: Link2,
};

function formatMonthYear(iso: string | null, locale: Locale) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function dateRange(
  start: string | null,
  end: string | null,
  current: string | null,
  locale: Locale,
) {
  const startLabel = formatMonthYear(start, locale);
  const endLabel = current || formatMonthYear(end, locale);
  if (startLabel && endLabel) return `${startLabel} – ${endLabel}`;
  return startLabel || endLabel || "";
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function groupSkills(skills: PublicTeamSkill[], fallbackCategory: string) {
  const groups = new Map<string, PublicTeamSkill[]>();
  for (const skill of skills) {
    const key = skill.category?.trim() || fallbackCategory;
    const existing = groups.get(key) || [];
    existing.push(skill);
    groups.set(key, existing);
  }
  return Array.from(groups.entries());
}

function ProfileSection({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="premium-card p-5 sm:p-7"
    >
      <p className="eyebrow">{eyebrow}</p>
      <h2
        id={id}
        className="mt-3 text-balance text-2xl font-semibold tracking-tight text-primary sm:text-3xl"
      >
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function ExperienceTimeline({
  locale,
  profile,
}: {
  locale: Locale;
  profile: PublicTeamMemberProfile;
}) {
  const copy = teamCopy[locale];
  return (
    <ol className="relative grid gap-6 border-l border-border/80 pl-5 sm:pl-6">
      {profile.experiences.map((experience) => {
        const range = dateRange(
          experience.startDate,
          experience.endDate,
          experience.isCurrent ? copy.profile.current : null,
          locale,
        );
        return (
          <li key={experience.id} className="relative">
            <span
              className={cn(
                "absolute -left-[1.72rem] top-1.5 size-2.5 rounded-full border-2 sm:-left-[1.97rem]",
                experience.isCurrent
                  ? "border-emerald-400 bg-emerald-400"
                  : "border-accent bg-background",
              )}
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-primary sm:text-lg">
                  {experience.position}
                </h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-accent-2">
                  <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />
                  {experience.organization}
                </p>
              </div>
              {range ? (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border/70 bg-surface-strong/60 px-2.5 py-1 text-[11px] font-medium text-muted">
                  <CalendarDays className="size-3" aria-hidden="true" />
                  {range}
                </span>
              ) : null}
            </div>
            {experience.location ? (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-muted">
                <MapPin className="size-3.5" aria-hidden="true" />
                {experience.location}
              </p>
            ) : null}
            {experience.description ? (
              <p className="mt-2.5 whitespace-pre-line text-sm leading-7 text-muted">
                {experience.description}
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function PortfolioCard({
  locale,
  item,
}: {
  locale: Locale;
  item: PublicTeamPortfolioItem;
}) {
  const copy = teamCopy[locale];
  const completion = formatMonthYear(item.completionDate, locale);
  return (
    <article className="overflow-hidden rounded-[1.5rem] border border-border/70 bg-background/60">
      {item.coverImageUrl ? (
        <div className="relative aspect-[16/9] overflow-hidden bg-surface-strong">
          <TeamImage
            src={item.coverImageUrl}
            alt={item.coverImageAlt}
            fill
            sizes="(min-width: 1024px) 720px, 100vw"
            className="object-cover"
          />
        </div>
      ) : null}
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-primary sm:text-xl">
              {item.title}
            </h3>
            {item.role ? (
              <p className="mt-1 text-sm font-medium text-accent-2">
                {copy.profile.contribution}: {item.role}
              </p>
            ) : null}
          </div>
          {completion ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border/70 bg-surface-strong/60 px-2.5 py-1 text-[11px] font-medium text-muted">
              <CheckCircle2 className="size-3" aria-hidden="true" />
              {copy.profile.completed} {completion}
            </span>
          ) : null}
        </div>

        <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted">
          {item.description}
        </p>

        {item.technologies.length ? (
          <div className="mt-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
              {copy.profile.technologies}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {item.technologies.map((technology) => (
                <span
                  key={technology}
                  className="rounded-full border border-border/70 bg-surface-strong/60 px-2.5 py-1 text-[11px] font-medium text-muted"
                >
                  {technology}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {item.galleryImages.length ? (
          <TeamPortfolioGallery
            images={item.galleryImages}
            label={copy.profile.galleryLabel}
            title={item.title}
          />
        ) : null}

        {item.projectUrl || item.repositoryUrl || item.caseStudies.length ? (
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {item.projectUrl ? (
              <a
                href={item.projectUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-2 text-xs font-semibold text-accent transition hover:bg-accent/20"
              >
                {copy.profile.viewProject}
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </a>
            ) : null}
            {item.repositoryUrl ? (
              <a
                href={item.repositoryUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-3.5 py-2 text-xs font-semibold text-muted transition hover:border-accent/40 hover:text-primary"
              >
                <Code2 className="size-3.5" aria-hidden="true" />
                {copy.profile.viewRepository}
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            ) : null}
            {item.caseStudies.map((caseStudy) => (
              <Link
                key={caseStudy.slug}
                href={getLocalizedHref(locale, `/portfolio/${caseStudy.slug}`)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-3.5 py-2 text-xs font-semibold text-muted transition hover:border-accent/40 hover:text-primary"
              >
                <BookOpenText className="size-3.5" aria-hidden="true" />
                {copy.profile.relatedCaseStudy}: {caseStudy.title}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

function SocialLinkRow({ link }: { link: PublicTeamSocialLink }) {
  const Icon = SOCIAL_ICONS[link.platform as TeamSocialPlatformValue] ?? Link2;
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/60 px-3.5 py-2.5 text-sm text-muted transition hover:border-accent/40 hover:text-primary"
    >
      <span className="inline-flex min-w-0 items-center gap-2.5">
        <Icon className="size-4 shrink-0 text-accent" aria-hidden="true" />
        <span className="truncate font-medium">{link.label}</span>
      </span>
      <ArrowUpRight className="size-3.5 shrink-0 opacity-60 transition group-hover:opacity-100" aria-hidden="true" />
    </a>
  );
}

export function TeamProfile({
  locale,
  profile,
  related = [],
  showBackLink = true,
}: {
  locale: Locale;
  profile: PublicTeamMemberProfile;
  related?: PublicTeamCard[];
  showBackLink?: boolean;
}) {
  const copy = teamCopy[locale];
  const featuredSkills = highlightSkills(profile.skills, 6);
  const skillGroups = groupSkills(profile.skills, copy.departmentFallback);
  const biographyParagraphs = toParagraphs(profile.biography);
  const inquiryHref = getTeamInquiryHref(locale, profile.slug);
  const experienceLabel =
    profile.yearsOfExperience && profile.yearsOfExperience > 0
      ? `${profile.yearsOfExperience} ${
          profile.yearsOfExperience === 1
            ? copy.profile.experienceYear
            : copy.profile.experienceYears
        }`
      : null;
  const locationLabel = [profile.location, profile.country].filter(Boolean).join(", ");
  const hasEducationSection =
    profile.educations.length > 0 || profile.certifications.length > 0;

  return (
    <article className="pb-16 sm:pb-20">
      <div className="container pt-5 sm:pt-8">
        {showBackLink ? (
          <Link
            href={getTeamIndexPath(locale)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-primary"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            {copy.profile.backToTeam}
          </Link>
        ) : null}

        <header className="premium-card mt-4 overflow-hidden">
          <div className="relative h-40 bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,0.28),transparent_55%),radial-gradient(circle_at_80%_70%,rgba(251,113,133,0.2),transparent_55%)] sm:h-52 md:h-60">
            {profile.coverImageUrl ? (
              <TeamImage
                src={profile.coverImageUrl}
                alt={profile.coverImageAlt}
                fill
                priority
                sizes="(min-width: 1280px) 1200px, 100vw"
                className="object-cover"
              />
            ) : null}
            <div
              className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent"
              aria-hidden="true"
            />
          </div>

          <div className="relative px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <div className="relative size-28 shrink-0 overflow-hidden rounded-[1.75rem] border-4 border-surface bg-surface-strong shadow-xl sm:size-36">
                  {profile.profileImageUrl ? (
                    <TeamImage
                      src={profile.profileImageUrl}
                      alt={profile.profileImageAlt}
                      fill
                      priority
                      sizes="144px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-3xl font-semibold text-primary/80">
                      {initials(profile.displayName)}
                    </div>
                  )}
                </div>

                <div className="min-w-0 pb-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {profile.isFounder ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-accent">
                        <Sparkles className="size-3" aria-hidden="true" />
                        {copy.directory.founderBadge}
                      </span>
                    ) : null}
                    {profile.isFeatured ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-300">
                        <Star className="size-3" aria-hidden="true" />
                        {copy.directory.featuredBadge}
                      </span>
                    ) : null}
                    {profile.department ? (
                      <span className="rounded-full border border-border bg-background/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                        {profile.department.name}
                      </span>
                    ) : null}
                  </div>
                  <h1 className="mt-2.5 break-words text-3xl font-semibold tracking-tight text-primary sm:text-4xl lg:text-5xl">
                    {profile.displayName}
                  </h1>
                  <p className="mt-1.5 text-base font-medium text-accent-2 sm:text-lg">
                    {profile.professionalTitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                <Link
                  href={inquiryHref}
                  className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
                >
                  {copy.profile.ctaAction}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <p className="mt-5 max-w-3xl text-base leading-8 text-muted sm:text-lg">
              {profile.shortBio}
            </p>

            <dl className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm text-muted">
              {locationLabel ? (
                <div className="inline-flex items-center gap-1.5">
                  <dt className="sr-only">{copy.profile.location}</dt>
                  <MapPin className="size-4 text-accent" aria-hidden="true" />
                  <dd>
                    <span className="text-muted">{copy.profile.location}: </span>
                    <span className="font-medium text-primary">{locationLabel}</span>
                  </dd>
                </div>
              ) : null}
              {experienceLabel ? (
                <div className="inline-flex items-center gap-1.5">
                  <dt className="sr-only">{copy.profile.experience}</dt>
                  <Clock className="size-4 text-accent" aria-hidden="true" />
                  <dd className="font-medium text-primary">{experienceLabel}</dd>
                </div>
              ) : null}
              {profile.availability ? (
                <div className="inline-flex items-center gap-1.5">
                  <dt className="sr-only">{copy.profile.availability}</dt>
                  <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <dd className="font-medium text-emerald-500 dark:text-emerald-300">
                    {profile.availability}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </header>
      </div>

      <div className="container mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="grid min-w-0 gap-6">
          <ProfileSection
            id="profile-about"
            eyebrow={copy.profile.aboutEyebrow}
            title={copy.profile.about}
          >
            <div className="space-y-4 text-base leading-8 text-muted">
              <p className="font-medium text-primary">{profile.shortBio}</p>
              {biographyParagraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </ProfileSection>

          {profile.philosophy ? (
            <section
              aria-labelledby="profile-philosophy"
              className="gradient-border rounded-[1.75rem]"
            >
              <div className="elevated-panel p-5 sm:p-7">
                <p className="eyebrow">{copy.profile.philosophyEyebrow}</p>
                <h2
                  id="profile-philosophy"
                  className="mt-3 flex items-center gap-2 text-2xl font-semibold tracking-tight text-primary"
                >
                  <Quote className="size-5 text-accent" aria-hidden="true" />
                  {copy.profile.philosophy}
                </h2>
                <div className="mt-4 space-y-3 text-base leading-8 text-muted">
                  {toParagraphs(profile.philosophy).map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </section>
          ) : null}

          {profile.skills.length ? (
            <ProfileSection
              id="profile-skills"
              eyebrow={copy.profile.skillsEyebrow}
              title={copy.profile.skills}
            >
              {featuredSkills.length ? (
                <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-accent/25 bg-accent/5 px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
                    <Star className="size-3.5" aria-hidden="true" />
                    {copy.profile.primarySkill}
                  </span>
                  {featuredSkills.map((skill) => (
                    <span
                      key={skill.slug}
                      className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent"
                    >
                      {skill.name}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="grid gap-5">
                {skillGroups.map(([category, skills]) => (
                  <div key={category}>
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                      {category}
                    </h3>
                    <ul className="mt-2.5 flex flex-wrap gap-2">
                      {skills.map((skill) => (
                        <li
                          key={skill.slug}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium",
                            skill.isFeatured
                              ? "border-accent/40 bg-accent/10 text-accent"
                              : "border-border/70 bg-surface-strong/60 text-muted",
                          )}
                        >
                          {skill.isFeatured ? (
                            <Star className="size-3" aria-hidden="true" />
                          ) : (
                            <Wrench className="size-3 opacity-70" aria-hidden="true" />
                          )}
                          {skill.name}
                          {skill.proficiencyLevel ? (
                            <span className="text-[10px] opacity-70">
                              · {skill.proficiencyLevel}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </ProfileSection>
          ) : null}

          {profile.experiences.length ? (
            <ProfileSection
              id="profile-experience"
              eyebrow={copy.profile.experienceEyebrow}
              title={copy.profile.experience}
            >
              <ExperienceTimeline locale={locale} profile={profile} />
            </ProfileSection>
          ) : null}

          {hasEducationSection ? (
            <ProfileSection
              id="profile-education"
              eyebrow={copy.profile.educationEyebrow}
              title={copy.profile.education}
            >
              <div className="grid gap-6">
                {profile.educations.length ? (
                  <ul className="grid gap-4">
                    {profile.educations.map((education) => {
                      const range = dateRange(
                        education.startDate,
                        education.endDate,
                        null,
                        locale,
                      );
                      return (
                        <li
                          key={education.id}
                          className="rounded-2xl border border-border/70 bg-background/60 p-4 sm:p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="flex items-start gap-2 text-base font-semibold text-primary">
                                <GraduationCap className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                                {education.qualification}
                              </h3>
                              <p className="mt-1 pl-6 text-sm font-medium text-accent-2">
                                {education.institution}
                              </p>
                              {education.fieldOfStudy ? (
                                <p className="mt-1 pl-6 text-xs text-muted">
                                  {education.fieldOfStudy}
                                </p>
                              ) : null}
                            </div>
                            {range ? (
                              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border/70 bg-surface-strong/60 px-2.5 py-1 text-[11px] font-medium text-muted">
                                <CalendarDays className="size-3" aria-hidden="true" />
                                {range}
                              </span>
                            ) : null}
                          </div>
                          {education.description ? (
                            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted">
                              {education.description}
                            </p>
                          ) : null}
                          {education.credentialUrl ? (
                            <a
                              href={education.credentialUrl}
                              target="_blank"
                              rel="noopener noreferrer nofollow"
                              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                            >
                              {copy.profile.verifyCredential}
                              <ExternalLink className="size-3" aria-hidden="true" />
                            </a>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                {profile.certifications.length ? (
                  <div>
                    <p className="eyebrow">{copy.profile.certificationsEyebrow}</p>
                    <h3 className="mt-2 text-xl font-semibold text-primary">
                      {copy.profile.certifications}
                    </h3>
                    <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                      {profile.certifications.map((certification) => {
                        const range = dateRange(
                          certification.issueDate,
                          certification.expiryDate,
                          null,
                          locale,
                        );
                        return (
                          <li
                            key={certification.id}
                            className="rounded-2xl border border-border/70 bg-background/60 p-4"
                          >
                            <div className="flex items-start gap-2.5">
                              <Award className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-primary">
                                  {certification.name}
                                </p>
                                <p className="mt-0.5 text-xs font-medium text-accent-2">
                                  {certification.issuingOrganization}
                                </p>
                                {range ? (
                                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-muted">
                                    <CalendarDays className="size-3" aria-hidden="true" />
                                    {range}
                                  </p>
                                ) : null}
                                {certification.credentialId ? (
                                  <p className="mt-1 break-all font-mono text-[10px] text-muted">
                                    {certification.credentialId}
                                  </p>
                                ) : null}
                                {certification.description ? (
                                  <p className="mt-2 text-xs leading-6 text-muted">
                                    {certification.description}
                                  </p>
                                ) : null}
                                {certification.credentialUrl ? (
                                  <a
                                    href={certification.credentialUrl}
                                    target="_blank"
                                    rel="noopener noreferrer nofollow"
                                    className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                                  >
                                    {copy.profile.verifyCredential}
                                    <ExternalLink className="size-3" aria-hidden="true" />
                                  </a>
                                ) : null}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
              </div>
            </ProfileSection>
          ) : null}

          <ProfileSection
            id="profile-portfolio"
            eyebrow={copy.profile.portfolioEyebrow}
            title={copy.profile.portfolio}
          >
            {profile.portfolioItems.length ? (
              <div className="grid gap-5">
                {profile.portfolioItems.map((item) => (
                  <PortfolioCard key={item.id} locale={locale} item={item} />
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
                {copy.profile.portfolioEmpty}
              </p>
            )}
          </ProfileSection>
        </div>

        <aside className="grid gap-4 lg:sticky lg:top-24">
          <section className="gradient-border rounded-[1.75rem]">
            <div className="elevated-panel p-5 sm:p-6">
              <p className="eyebrow">{copy.profile.ctaEyebrow}</p>
              <h2 className="mt-3 text-xl font-semibold tracking-tight text-primary">
                {copy.profile.ctaTitle}
              </h2>
              <p className="mt-2.5 text-sm leading-7 text-muted">
                {copy.profile.ctaBody}
              </p>
              <Link
                href={inquiryHref}
                className="btn-primary mt-5 inline-flex w-full items-center justify-center gap-2 px-5 py-2.5 text-sm"
              >
                {copy.profile.ctaAction}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <p className="mt-3 text-[11px] leading-5 text-muted">
                {copy.profile.ctaNote}
              </p>
            </div>
          </section>

          <section className="premium-card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-primary">
              <UsersRound className="size-4 text-accent" aria-hidden="true" />
              {profile.displayName}
            </h2>
            <dl className="mt-4 grid gap-3 text-sm">
              {profile.department ? (
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">{locale === "fr" ? "Département" : "Department"}</dt>
                  <dd className="text-right font-medium text-primary">
                    {profile.department.name}
                  </dd>
                </div>
              ) : null}
              {locationLabel ? (
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">{copy.profile.location}</dt>
                  <dd className="text-right font-medium text-primary">
                    {locationLabel}
                  </dd>
                </div>
              ) : null}
              {experienceLabel ? (
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">
                    {locale === "fr" ? "Expérience" : "Experience"}
                  </dt>
                  <dd className="text-right font-medium text-primary">
                    {experienceLabel}
                  </dd>
                </div>
              ) : null}
              {profile.availability ? (
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">{copy.profile.availability}</dt>
                  <dd className="text-right font-medium text-emerald-500 dark:text-emerald-300">
                    {profile.availability}
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          {profile.socialLinks.length ? (
            <section className="premium-card p-5">
              <p className="eyebrow">{copy.profile.socialLinksEyebrow}</p>
              <h2 className="mt-2 text-sm font-semibold text-primary">
                {copy.profile.socialLinks}
              </h2>
              <div className="mt-4 grid gap-2">
                {profile.socialLinks.map((link) => (
                  <SocialLinkRow key={link.id} link={link} />
                ))}
              </div>
            </section>
          ) : null}
        </aside>
      </div>

      {related.length ? (
        <section
          aria-labelledby="profile-related"
          className="container mt-14 sm:mt-16"
        >
          <div className="max-w-2xl">
            <p className="eyebrow">{copy.profile.relatedEyebrow}</p>
            <h2
              id="profile-related"
              className="mt-3 text-balance text-3xl font-semibold tracking-tight text-primary sm:text-4xl"
            >
              {copy.profile.relatedTitle}
            </h2>
            <p className="mt-3 text-base leading-8 text-muted">
              {copy.profile.relatedDescription}
            </p>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((member) => (
              <TeamMemberCard key={member.id} locale={locale} member={member} />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
