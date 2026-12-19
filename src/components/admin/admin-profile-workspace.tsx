"use client";

import {
  AtSign,
  BriefcaseBusiness,
  Camera,
  CheckCircle2,
  ImagePlus,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import {
  changeAdminPasswordAction,
  updateAdminProfileAction,
  type ProfileActionState,
} from "@/app/[locale]/admin/profile/actions";
import { AdminAvatar } from "@/components/admin/admin-avatar";
import { PasswordInput } from "@/components/ui/password-input";
import type { Locale } from "@/content/site";
import { cn } from "@/lib/utils";

export type ProfileUser = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  roleLabel: string;
  roleLevel: number;
  jobTitle: string | null;
  phone: string | null;
  bio: string | null;
  avatarUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string | null;
  passwordChangedAt: string | null;
  permissionCount: number;
};

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

function formatDate(value: string | null | undefined, withTime = false) {
  if (!value) return "Not yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not yet";
  return new Intl.DateTimeFormat("en-US", withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }).format(date);
}

function passwordScore(value: string) {
  if (!value) return { score: 0, label: "Empty", tone: "bg-border" };
  let score = 0;
  if (value.length >= 10) score += 1;
  if (value.length >= 14) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  if (score <= 2) return { score, label: "Weak", tone: "bg-rose-400" };
  if (score === 3) return { score, label: "Fair", tone: "bg-amber-400" };
  if (score === 4) return { score, label: "Strong", tone: "bg-cyan-400" };
  return { score, label: "Excellent", tone: "bg-emerald-400" };
}

function StatusMessage({ state }: { state: ProfileActionState }) {
  if (!state) return null;
  if (state.ok) {
    return (
      <p role="status" className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-medium text-emerald-300">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
        <span className="break-words">{state.message || "Saved."}</span>
      </p>
    );
  }
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-sm font-medium text-rose-300">
      <XCircle className="mt-0.5 size-4 shrink-0" />
      <span className="break-words">{state.error || "Something went wrong."}</span>
    </p>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <span className="text-xs font-medium text-rose-400">{message}</span>;
}

function ProfileField({
  label,
  icon: Icon,
  children,
  error,
  hint,
}: {
  label: string;
  icon: typeof UserRound;
  children: React.ReactNode;
  error?: string;
  hint?: string;
}) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
        <Icon className="size-3.5 text-accent" />
        {label}
      </span>
      {children}
      {error ? <FieldError message={error} /> : hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function AdminProfileWorkspace({ locale, user: initialUser }: { locale: Locale; user: ProfileUser }) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialUser.avatarUrl);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarSuccess, setAvatarSuccess] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordFormResetKey, setPasswordFormResetKey] = useState(0);
  const strength = useMemo(() => passwordScore(newPassword), [newPassword]);

  const [profileState, profileAction, profilePending] = useActionState(
    async (_previous: ProfileActionState, formData: FormData) => {
      const result = await updateAdminProfileAction(null, formData);
      if (result?.ok) {
        router.refresh();
        window.dispatchEvent(new CustomEvent("admin-profile-updated"));
      }
      return result;
    },
    null,
  );
  const [passwordState, passwordAction, passwordPending] = useActionState(
    async (_previous: ProfileActionState, formData: FormData) => {
      const result = await changeAdminPasswordAction(null, formData);
      if (result?.ok) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordFormResetKey((value) => value + 1);
        router.refresh();
      }
      return result;
    },
    null,
  );

  useEffect(() => {
    if (!avatarSuccess) return;
    const timer = window.setTimeout(() => setAvatarSuccess(null), 4000);
    return () => window.clearTimeout(timer);
  }, [avatarSuccess]);

  function uploadFile(file: File) {
    setAvatarError(null);
    setAvatarSuccess(null);
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setAvatarError("Choose a JPEG, PNG, WebP or AVIF image.");
      return;
    }
    if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
      setAvatarError("Profile photos must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    setProgress(4);
    const form = new FormData();
    form.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/profile/avatar");
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setProgress(Math.max(4, Math.min(92, Math.round((event.loaded / event.total) * 92))));
      }
    };
    xhr.onerror = () => {
      setUploading(false);
      setProgress(0);
      setAvatarError("Upload failed. Check your connection and try again.");
    };
    xhr.onload = () => {
      setUploading(false);
      setProgress(100);
      let payload: { ok?: boolean; avatarUrl?: string; error?: string } = {};
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        payload = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && payload.ok && payload.avatarUrl) {
        setAvatarUrl(payload.avatarUrl);
        setAvatarSuccess("Profile photo updated.");
        router.refresh();
      } else {
        setAvatarError(payload.error || "The photo could not be uploaded. Please try again.");
      }
      window.setTimeout(() => setProgress(0), 500);
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    xhr.send(form);
  }

  async function removeAvatar() {
    setRemoving(true);
    setAvatarError(null);
    setAvatarSuccess(null);
    try {
      const response = await fetch("/api/admin/profile/avatar", { method: "DELETE", credentials: "same-origin" });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        setAvatarError(payload.error || "The photo could not be removed.");
        return;
      }
      setAvatarUrl(null);
      setAvatarSuccess("Profile photo removed.");
      router.refresh();
    } catch {
      setAvatarError("The photo could not be removed. Check your connection.");
    } finally {
      setRemoving(false);
    }
  }

  const user = initialUser;
  const displayName = user.name || user.email;
  const stats: Array<{ label: string; value: string; detail?: string }> = [
    { label: "Role", value: user.roleLabel, detail: `Level ${user.roleLevel}` },
    { label: "Permissions", value: `${user.permissionCount} granted`, detail: "Role-based access" },
    { label: "Last sign-in", value: formatDate(user.lastLoginAt, true) },
    { label: "Member since", value: formatDate(user.createdAt) },
  ];

  return (
    <div className="grid min-w-0 gap-6 xl:grid-cols-[20rem_minmax(0,1fr)]">
      {/* Left identity column */}
      <aside className="grid min-w-0 content-start gap-5">
        <section className="relative overflow-hidden rounded-[1.75rem] border border-border bg-surface/80 p-5 shadow-[0_24px_70px_-32px_rgba(8,20,36,0.45)] backdrop-blur-2xl sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-accent-2/20 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 size-48 rounded-full bg-accent-3/10 blur-3xl" aria-hidden="true" />

          <div className="relative flex flex-col items-center text-center">
            <div
              className={cn(
                "group relative rounded-full p-1.5 transition",
                dragging ? "bg-accent/20 ring-2 ring-accent/50" : "bg-gradient-to-br from-accent/25 via-accent-2/20 to-emerald-400/20",
              )}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                const file = event.dataTransfer.files?.[0];
                if (file && !uploading) uploadFile(file);
              }}
            >
              <AdminAvatar name={user.name} email={user.email} src={avatarUrl} size="hero" ring={false} />
              {uploading ? (
                <span className="absolute inset-1.5 grid place-items-center rounded-full bg-background/70 backdrop-blur-sm">
                  <Loader2 className="size-7 animate-spin text-accent" />
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-1 right-1 grid size-9 place-items-center rounded-full border border-background/70 bg-accent text-[#001018] shadow-lg transition hover:scale-105"
                  aria-label="Change profile photo"
                >
                  <Camera className="size-4" />
                </button>
              )}
            </div>

            <h2 className="mt-4 max-w-full break-words text-xl font-semibold text-primary">{user.name || "Admin user"}</h2>
            <p className="mt-0.5 max-w-full break-all text-sm text-muted">{user.email}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-accent">
              <ShieldCheck className="size-3.5" />
              {user.roleLabel}
            </span>
            {user.jobTitle ? <p className="mt-2 text-sm font-medium text-muted">{user.jobTitle}</p> : null}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) uploadFile(file);
            }}
          />

          <div className="relative mt-5 grid gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={uploading || removing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-3.5 py-2.5 text-sm font-semibold text-accent transition hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {uploading ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
                {uploading ? `Uploading ${progress}%` : avatarUrl ? "Replace photo" : "Upload photo"}
              </button>
              {avatarUrl ? (
                <button
                  type="button"
                  disabled={uploading || removing}
                  onClick={removeAvatar}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold text-muted transition hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-60"
                  aria-label="Remove profile photo"
                >
                  {removing ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                </button>
              ) : null}
            </div>
            {uploading ? (
              <div className="h-1.5 overflow-hidden rounded-full bg-background" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-gradient-to-r from-accent via-accent-2 to-emerald-400 transition-[width] duration-300" style={{ width: `${progress}%` }} />
              </div>
            ) : (
              <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted">
                <ImagePlus className="size-3.5" />
                Drag &amp; drop or click · JPEG, PNG, WebP, AVIF · max 5 MB
              </p>
            )}
            {avatarError ? (
              <p role="alert" className="flex items-start gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                <X className="mt-0.5 size-3.5 shrink-0" /> <span className="break-words">{avatarError}</span>
              </p>
            ) : null}
            {avatarSuccess ? (
              <p role="status" className="flex items-start gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" /> <span className="break-words">{avatarSuccess}</span>
              </p>
            ) : null}
          </div>
        </section>

        <section className="rounded-[1.75rem] border border-border bg-surface/80 p-5 backdrop-blur-2xl">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
            <Sparkles className="size-3.5" /> Account overview
          </p>
          <dl className="mt-4 grid gap-3">
            {stats.map((item) => (
              <div key={item.label} className="flex min-w-0 items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted">{item.label}</dt>
                <dd className="min-w-0 text-right text-sm font-semibold text-primary">
                  <span className="block break-words">{item.value}</span>
                  {item.detail ? <span className="mt-0.5 block text-[11px] font-normal text-muted">{item.detail}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </aside>

      {/* Right forms column */}
      <div className="grid min-w-0 content-start gap-5">
        <section className="rounded-[1.75rem] border border-border bg-surface/80 p-5 shadow-[0_24px_70px_-36px_rgba(8,20,36,0.4)] backdrop-blur-2xl sm:p-7">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">Personal profile</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-primary">Customize your info</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                This information appears across the admin workspace for teammates and audit records.
              </p>
            </div>
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent">
              <UserRound className="size-5" />
            </span>
          </header>

          <form action={profileAction} className="mt-6 grid gap-5">
            <input type="hidden" name="locale" value={locale} />
            <div className="grid gap-4 sm:grid-cols-2">
              <ProfileField label="Full name" icon={UserRound} error={profileState?.fieldErrors?.name}>
                <input
                  className="form-input min-w-0 text-sm"
                  name="name"
                  defaultValue={user.name || ""}
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  placeholder="e.g. Ada Lovelace"
                />
              </ProfileField>
              <ProfileField label="Work email" icon={Mail} error={profileState?.fieldErrors?.email} hint="Used to sign in to the admin workspace.">
                <input
                  className="form-input min-w-0 text-sm"
                  name="email"
                  type="email"
                  defaultValue={user.email}
                  required
                  maxLength={180}
                  autoComplete="email"
                  placeholder="name@techiadigital.com"
                />
              </ProfileField>
              <ProfileField label="Job title" icon={BriefcaseBusiness} error={profileState?.fieldErrors?.jobTitle}>
                <input
                  className="form-input min-w-0 text-sm"
                  name="jobTitle"
                  defaultValue={user.jobTitle || ""}
                  maxLength={120}
                  autoComplete="organization-title"
                  placeholder="e.g. Operations Manager"
                />
              </ProfileField>
              <ProfileField label="Phone" icon={Phone} error={profileState?.fieldErrors?.phone}>
                <input
                  className="form-input min-w-0 text-sm"
                  name="phone"
                  type="tel"
                  defaultValue={user.phone || ""}
                  maxLength={40}
                  autoComplete="tel"
                  placeholder="+237 6 00 00 00 00"
                />
              </ProfileField>
            </div>

            <ProfileField label="Short bio" icon={AtSign} error={profileState?.fieldErrors?.bio} hint="Up to 600 characters. Visible to teammates in admin surfaces.">
              <textarea
                className="form-input min-h-28 min-w-0 resize-y text-sm"
                name="bio"
                defaultValue={user.bio || ""}
                maxLength={600}
                placeholder="What you focus on at teChia Digital Solutions…"
              />
            </ProfileField>

            <StatusMessage state={profileState} />

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border/70 pt-4">
              <span className="mr-auto hidden text-xs text-muted sm:block">
                Signed in as <span className="font-semibold text-primary">{displayName || user.email}</span>
              </span>
              <button
                type="submit"
                disabled={profilePending}
                className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {profilePending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                {profilePending ? "Saving…" : "Save profile"}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-[1.75rem] border border-border bg-surface/80 p-5 shadow-[0_24px_70px_-36px_rgba(8,20,36,0.4)] backdrop-blur-2xl sm:p-7">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">Security</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-primary">Change password</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                Use at least 10 characters. Last changed:{" "}
                <span className="font-medium text-primary">{formatDate(user.passwordChangedAt, true)}</span>.
              </p>
            </div>
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent">
              <KeyRound className="size-5" />
            </span>
          </header>

          <form key={passwordFormResetKey} action={passwordAction} className="mt-6 grid gap-4">
            <input type="hidden" name="locale" value={locale} />
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="grid min-w-0 content-start gap-1.5">
                <PasswordInput
                  name="currentPassword"
                  label="Current password"
                  autoComplete="current-password"
                  required
                  maxLength={200}
                  value={currentPassword}
                  onValueChange={setCurrentPassword}
                  placeholder="Enter current password"
                  inputClassName="min-w-0 text-sm"
                />
                <FieldError message={passwordState?.fieldErrors?.currentPassword} />
              </div>
              <div className="grid min-w-0 content-start gap-1.5">
                <PasswordInput
                  name="newPassword"
                  label="New password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  maxLength={200}
                  value={newPassword}
                  onValueChange={setNewPassword}
                  placeholder="At least 10 characters"
                  inputClassName="min-w-0 text-sm"
                />
                <FieldError message={passwordState?.fieldErrors?.newPassword} />
              </div>
              <div className="grid min-w-0 content-start gap-1.5">
                <PasswordInput
                  name="confirmPassword"
                  label="Confirm new password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  maxLength={200}
                  value={confirmPassword}
                  onValueChange={setConfirmPassword}
                  placeholder="Repeat new password"
                  inputClassName="min-w-0 text-sm"
                />
                <FieldError message={passwordState?.fieldErrors?.confirmPassword} />
              </div>
            </div>

            {newPassword ? (
              <div className="grid gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">Password strength</span>
                  <span className="font-semibold text-primary">{strength.label}</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((step) => (
                    <span
                      key={step}
                      className={cn(
                        "h-1.5 rounded-full transition-colors",
                        step <= strength.score ? strength.tone : "bg-border/70",
                      )}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            <StatusMessage state={passwordState} />

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border/70 pt-4">
              <button
                type="submit"
                disabled={passwordPending}
                className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {passwordPending ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                {passwordPending ? "Updating password…" : "Update password"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
