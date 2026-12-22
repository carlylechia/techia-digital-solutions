import { FolderKanban, Plus, Trash2 } from "lucide-react";
import { TeamActionForm } from "./TeamActionForm";
import { TeamGalleryField, type GalleryImageValue } from "./TeamGalleryField";
import { TeamImageField } from "./TeamImageField";
import {
  teamCheckboxClass,
  teamHintClass,
  teamInputClass,
  teamLabelClass,
  teamSectionClass,
  teamTextareaClass,
} from "./team-form-styles";
import {
  createTeamPortfolioItemAction,
  deleteTeamPortfolioItemAction,
  updateTeamPortfolioItemAction,
} from "@/app/[locale]/admin/team/actions";

export type TeamPortfolioRow = {
  id: string;
  slug: string;
  titleEn: string;
  titleFr: string | null;
  descriptionEn: string;
  descriptionFr: string | null;
  roleEn: string | null;
  roleFr: string | null;
  projectUrl: string | null;
  repositoryUrl: string | null;
  coverImageUrl: string | null;
  coverImagePublicId: string | null;
  coverImageAlt: string | null;
  galleryImages: unknown;
  technologies: string[];
  completionDate: Date | null;
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
  caseStudies: Array<{
    caseStudy: { id: string; slug: string; title: string; published: boolean };
  }>;
};

export type TeamCaseStudyOption = {
  id: string;
  slug: string;
  title: string;
  published: boolean;
};

function dateInput(value: Date | null | undefined) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function galleryDefaults(raw: unknown): GalleryImageValue[] {
  if (!Array.isArray(raw)) return [];
  const images: GalleryImageValue[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as { url?: unknown; publicId?: unknown; alt?: unknown };
    if (typeof record.url !== "string") continue;
    images.push({
      url: record.url,
      publicId: typeof record.publicId === "string" ? record.publicId : "",
      alt: typeof record.alt === "string" ? record.alt : "",
    });
  }
  return images.slice(0, 12);
}

function PortfolioFields({
  item,
  caseStudies,
}: {
  item?: TeamPortfolioRow;
  caseStudies: TeamCaseStudyOption[];
}) {
  const selectedIds = new Set(item?.caseStudies.map((link) => link.caseStudy.id) || []);
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={teamLabelClass}>
          Project title (English) *
          <input name="titleEn" required maxLength={140} defaultValue={item?.titleEn || ""} className={teamInputClass} />
        </label>
        <label className={teamLabelClass}>
          Project title (French)
          <input name="titleFr" maxLength={140} defaultValue={item?.titleFr || ""} className={teamInputClass} />
        </label>
        <label className={teamLabelClass}>
          Portfolio slug
          <input name="slug" maxLength={120} defaultValue={item?.slug || ""} placeholder="generated from title if blank" className={`${teamInputClass} font-mono text-xs`} />
          <span className={teamHintClass}>Unique per professional. Lowercase letters, numbers and hyphens.</span>
        </label>
        <label className={teamLabelClass}>
          Role (English)
          <input name="roleEn" maxLength={160} defaultValue={item?.roleEn || ""} className={teamInputClass} />
        </label>
        <label className={teamLabelClass}>
          Role (French)
          <input name="roleFr" maxLength={160} defaultValue={item?.roleFr || ""} className={teamInputClass} />
        </label>
        <label className={teamLabelClass}>
          Completion date
          <input name="completionDate" type="date" defaultValue={dateInput(item?.completionDate)} className={teamInputClass} />
        </label>
        <label className={`${teamLabelClass} sm:col-span-2`}>
          Description (English) *
          <textarea name="descriptionEn" required minLength={10} maxLength={5000} defaultValue={item?.descriptionEn || ""} className={teamTextareaClass} />
        </label>
        <label className={`${teamLabelClass} sm:col-span-2`}>
          Description (French)
          <textarea name="descriptionFr" maxLength={5000} defaultValue={item?.descriptionFr || ""} className={teamTextareaClass} />
        </label>
        <label className={teamLabelClass}>
          Project URL
          <input name="projectUrl" type="url" maxLength={500} defaultValue={item?.projectUrl || ""} placeholder="https://…" className={teamInputClass} />
        </label>
        <label className={teamLabelClass}>
          Repository URL
          <input name="repositoryUrl" type="url" maxLength={500} defaultValue={item?.repositoryUrl || ""} placeholder="https://…" className={teamInputClass} />
        </label>
        <label className={`${teamLabelClass} sm:col-span-2`}>
          Technologies & tools
          <textarea
            name="technologies"
            defaultValue={(item?.technologies || []).join(", ")}
            placeholder="Next.js, TypeScript, Figma"
            className={`${teamTextareaClass} min-h-20`}
          />
          <span className={teamHintClass}>Separate with commas or new lines (max 30).</span>
        </label>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="grid gap-3">
          <TeamImageField
            label="Project cover image"
            kind="portfolio"
            urlName="coverImageUrl"
            publicIdName="coverImagePublicId"
            defaultUrl={item?.coverImageUrl || ""}
            defaultPublicId={item?.coverImagePublicId || ""}
            aspect="wide"
          />
          <label className={teamLabelClass}>
            Cover alt text
            <input name="coverImageAlt" maxLength={200} defaultValue={item?.coverImageAlt || ""} className={teamInputClass} />
          </label>
        </div>
        <TeamGalleryField defaultValue={galleryDefaults(item?.galleryImages)} />
      </div>

      {caseStudies.length ? (
        <fieldset className="rounded-xl border border-border bg-background/60 p-3">
          <legend className="px-1 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
            Related teChia case studies
          </legend>
          <p className="mb-2 text-xs text-muted">Links existing published case studies; nothing is duplicated.</p>
          <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2">
            {caseStudies.map((caseStudy) => (
              <label key={caseStudy.id} className="flex items-start gap-2 rounded-lg border border-border/70 bg-surface/40 px-3 py-2 text-xs text-primary">
                <input
                  type="checkbox"
                  name="caseStudyIds"
                  value={caseStudy.id}
                  defaultChecked={selectedIds.has(caseStudy.id)}
                  className={`${teamCheckboxClass} mt-0.5`}
                />
                <span className="min-w-0">
                  <span className="block break-words font-medium">{caseStudy.title}</span>
                  <span className="block text-[10px] text-muted">
                    /portfolio/{caseStudy.slug}
                    {caseStudy.published ? "" : " · not published"}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted">
          No case studies exist yet in the site content. Portfolio items can still be saved without one.
        </p>
      )}

      <div className="flex flex-wrap items-end gap-5">
        <label className={teamLabelClass}>
          Sort order
          <input name="sortOrder" type="number" min={0} max={9999} defaultValue={item?.sortOrder ?? 0} className={`${teamInputClass} w-28`} />
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm font-medium text-primary">
          <input type="checkbox" name="isFeatured" defaultChecked={item?.isFeatured ?? false} className={teamCheckboxClass} />
          Featured project
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm font-medium text-primary">
          <input type="checkbox" name="isPublished" defaultChecked={item?.isPublished ?? true} className={teamCheckboxClass} />
          Show on public profile
        </label>
      </div>
    </div>
  );
}

export function TeamMemberPortfolioTab({
  locale,
  memberId,
  items,
  caseStudies,
  canManage,
}: {
  locale: string;
  memberId: string;
  items: TeamPortfolioRow[];
  caseStudies: TeamCaseStudyOption[];
  canManage: boolean;
}) {
  return (
    <div className="grid gap-4">
      <div className="rounded-2xl border border-border/70 bg-surface/40 p-4">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent">
          <FolderKanban className="size-3.5" /> Selected work
        </p>
        <p className="mt-1 text-sm leading-6 text-muted">
          Portfolio entries are shown on the public profile when marked as published. Gallery images and cover images
          upload to Cloudinary.
        </p>
      </div>

      {items.length ? (
        <div className="grid gap-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-strong">
                  {item.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.coverImageUrl} alt={item.coverImageAlt || item.titleEn} className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-[10px] uppercase tracking-[0.12em] text-muted">No cover</div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-primary">{item.titleEn}</p>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${item.isPublished ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300" : "border-amber-500/25 bg-amber-500/10 text-amber-300"}`}>
                      {item.isPublished ? "Public" : "Hidden"}
                    </span>
                    {item.isFeatured ? (
                      <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent">
                        Featured
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    /{item.slug} · Order {item.sortOrder}
                    {item.technologies.length ? ` · ${item.technologies.join(", ")}` : ""}
                  </p>
                  {item.caseStudies.length ? (
                    <p className="mt-1 text-xs text-muted">
                      Case studies: {item.caseStudies.map((link) => link.caseStudy.title).join(", ")}
                    </p>
                  ) : null}
                </div>
              </div>

              {canManage ? (
                <div className="mt-3 grid gap-3">
                  <details className="rounded-xl border border-border bg-surface/50 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-primary">Edit portfolio item</summary>
                    <div className="mt-3">
                      <TeamActionForm action={updateTeamPortfolioItemAction} submitLabel="Save portfolio item" compact>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="teamMemberId" value={memberId} />
                        <input type="hidden" name="id" value={item.id} />
                        <PortfolioFields item={item} caseStudies={caseStudies} />
                      </TeamActionForm>
                    </div>
                  </details>
                  <details className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3">
                    <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-rose-300">
                      <Trash2 className="size-3.5" /> Remove portfolio item
                    </summary>
                    <p className="mt-2 text-xs text-rose-200/80">
                      Removes the portfolio entry and its linked media. Related case studies are not affected.
                    </p>
                    <div className="mt-3">
                      <TeamActionForm action={deleteTeamPortfolioItemAction} submitLabel="Remove portfolio item" compact danger>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="teamMemberId" value={memberId} />
                        <input type="hidden" name="id" value={item.id} />
                      </TeamActionForm>
                    </div>
                  </details>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted">
          <FolderKanban className="mx-auto size-6 text-muted" aria-hidden="true" />
          <p className="mt-2 font-semibold text-primary">No portfolio items yet.</p>
        </div>
      )}

      {canManage ? (
        <div className={teamSectionClass}>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent">
            <Plus className="size-3.5" /> Add portfolio item
          </p>
          <div className="mt-4">
            <TeamActionForm action={createTeamPortfolioItemAction} submitLabel="Add portfolio item" compact>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="teamMemberId" value={memberId} />
              <PortfolioFields caseStudies={caseStudies} />
            </TeamActionForm>
          </div>
        </div>
      ) : null}
    </div>
  );
}
