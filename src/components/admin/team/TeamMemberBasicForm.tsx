import { TeamActionForm } from "./TeamActionForm";
import { TeamImageField } from "./TeamImageField";
import { TeamSlugField } from "./TeamSlugField";
import {
  teamCheckboxClass,
  teamHintClass,
  teamInputClass,
  teamLabelClass,
  teamSectionClass,
} from "./team-form-styles";
import type { TeamActionState } from "@/lib/team/types";
import {
  TEAM_AVAILABILITY_STATUSES,
  TEAM_RELATIONSHIP_DESCRIPTIONS,
  TEAM_RELATIONSHIP_LABELS,
  TEAM_RELATIONSHIP_TYPES,
} from "@/lib/team/constants";

export type TeamBasicFormMember = {
  id: string;
  firstName: string;
  lastName: string;
  displayName: string;
  slug: string;
  professionalTitleEn: string;
  professionalTitleFr: string | null;
  departmentId: string | null;
  relationshipType: string;
  availabilityStatus: string;
  yearsOfExperience: number | null;
  employmentStartDate: Date | null;
  location: string | null;
  country: string | null;
  isFounder: boolean;
  isFeatured: boolean;
  sortOrder: number;
  profileImageUrl: string | null;
  profileImagePublicId: string | null;
  profileImageAlt: string | null;
  coverImageUrl: string | null;
  coverImagePublicId: string | null;
  coverImageAlt: string | null;
};

function dateInput(value: Date | null | undefined) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export function TeamMemberBasicForm({
  locale,
  mode,
  member,
  departments,
  action,
}: {
  locale: string;
  mode: "create" | "edit";
  member?: TeamBasicFormMember;
  departments: Array<{ id: string; nameEn: string; nameFr: string; isActive: boolean }>;
  action: (state: TeamActionState, formData: FormData) => Promise<TeamActionState>;
}) {
  const isEdit = mode === "edit" && Boolean(member);
  return (
    <TeamActionForm
      action={action}
      submitLabel={isEdit ? "Save profile details" : "Create draft profile"}
      pendingLabel={isEdit ? "Saving…" : "Creating…"}
      helper={
        isEdit
          ? "Changes are saved immediately and public pages are revalidated."
          : "New profiles always start as drafts. You can complete the biography next."
      }
    >
      <input type="hidden" name="locale" value={locale} />
      {isEdit && member ? <input type="hidden" name="id" value={member.id} /> : null}

      <div className={teamSectionClass}>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Identity</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={teamLabelClass}>
            First name *
            <input name="firstName" required maxLength={80} defaultValue={member?.firstName || ""} className={teamInputClass} />
          </label>
          <label className={teamLabelClass}>
            Last name *
            <input name="lastName" required maxLength={80} defaultValue={member?.lastName || ""} className={teamInputClass} />
          </label>
          <label className={`${teamLabelClass} sm:col-span-2`}>
            Display name *
            <input name="displayName" required maxLength={120} defaultValue={member?.displayName || ""} className={teamInputClass} />
            <span className={teamHintClass}>The public name shown on cards, profiles and SEO metadata.</span>
          </label>
          <div className="sm:col-span-2">
            <TeamSlugField
              defaultValue={member?.slug || ""}
              label="Profile URL slug"
              hint={
                isEdit
                  ? "Changing the slug changes the public profile URL. Keep it stable once shared."
                  : "Leave blank to generate from the display name, or click Generate."
              }
            />
          </div>
        </div>
      </div>

      <div className={teamSectionClass}>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Role & classification</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={teamLabelClass}>
            Professional title (English) *
            <input name="professionalTitleEn" required minLength={2} maxLength={160} defaultValue={member?.professionalTitleEn || ""} className={teamInputClass} />
          </label>
          <label className={teamLabelClass}>
            Professional title (French)
            <input name="professionalTitleFr" maxLength={160} defaultValue={member?.professionalTitleFr || ""} className={teamInputClass} />
            <span className={teamHintClass}>Optional. French pages fall back to English when empty.</span>
          </label>
          <label className={teamLabelClass}>
            Department
            <select name="departmentId" defaultValue={member?.departmentId || ""} className={teamInputClass}>
              <option value="">No department</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.nameEn} / {department.nameFr}
                  {department.isActive ? "" : " (inactive)"}
                </option>
              ))}
            </select>
          </label>
          <label className={teamLabelClass}>
            Availability
            <select name="availabilityStatus" defaultValue={member?.availabilityStatus || "NOT_DISCLOSED"} className={teamInputClass}>
              {TEAM_AVAILABILITY_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.replaceAll("_", " ").toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          <label className={teamLabelClass}>
            Relationship type (internal)
            <select name="relationshipType" defaultValue={member?.relationshipType || "EMPLOYEE"} className={teamInputClass}>
              {TEAM_RELATIONSHIP_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TEAM_RELATIONSHIP_LABELS[type]}
                </option>
              ))}
            </select>
            <span className={teamHintClass}>
              Administrative only — never shown on public pages. {member ? TEAM_RELATIONSHIP_DESCRIPTIONS[member.relationshipType as keyof typeof TEAM_RELATIONSHIP_DESCRIPTIONS] : "Long-term core team member"}{" "}
              descriptions help admins choose.
            </span>
          </label>
          <label className={teamLabelClass}>
            Years of experience
            <input name="yearsOfExperience" type="number" min={0} max={70} defaultValue={member?.yearsOfExperience ?? ""} className={teamInputClass} />
            <span className={teamHintClass}>Optional and admin-entered only; never inferred.</span>
          </label>
          <label className={teamLabelClass}>
            Employment start date
            <input name="employmentStartDate" type="date" defaultValue={dateInput(member?.employmentStartDate)} className={teamInputClass} />
          </label>
          <label className={teamLabelClass}>
            Location
            <input name="location" maxLength={120} defaultValue={member?.location || ""} className={teamInputClass} placeholder="Douala" />
          </label>
          <label className={teamLabelClass}>
            Country
            <input name="country" maxLength={80} defaultValue={member?.country || ""} className={teamInputClass} placeholder="Cameroon" />
          </label>
          <label className={teamLabelClass}>
            Sort order
            <input name="sortOrder" type="number" min={0} max={9999} defaultValue={member?.sortOrder ?? 0} className={teamInputClass} />
            <span className={teamHintClass}>Lower numbers appear first in the directory.</span>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-5">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-primary">
            <input type="checkbox" name="isFounder" defaultChecked={member?.isFounder ?? false} className={teamCheckboxClass} />
            Founder badge
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-primary">
            <input type="checkbox" name="isFeatured" defaultChecked={member?.isFeatured ?? false} className={teamCheckboxClass} />
            Featured in the directory
          </label>
        </div>
      </div>

      <div className={teamSectionClass}>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Media</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="grid gap-3">
            <TeamImageField
              label="Portrait image"
              kind="portrait"
              urlName="profileImageUrl"
              publicIdName="profileImagePublicId"
              defaultUrl={member?.profileImageUrl || ""}
              defaultPublicId={member?.profileImagePublicId || ""}
              aspect="square"
            />
            <label className={teamLabelClass}>
              Portrait alt text
              <input name="profileImageAlt" maxLength={200} defaultValue={member?.profileImageAlt || ""} className={teamInputClass} placeholder="Portrait of …" />
            </label>
          </div>
          <div className="grid gap-3">
            <TeamImageField
              label="Cover image"
              kind="cover"
              urlName="coverImageUrl"
              publicIdName="coverImagePublicId"
              defaultUrl={member?.coverImageUrl || ""}
              defaultPublicId={member?.coverImagePublicId || ""}
              aspect="wide"
            />
            <label className={teamLabelClass}>
              Cover alt text
              <input name="coverImageAlt" maxLength={200} defaultValue={member?.coverImageAlt || ""} className={teamInputClass} placeholder="Workspace or abstract cover image" />
            </label>
          </div>
        </div>
      </div>
    </TeamActionForm>
  );
}
