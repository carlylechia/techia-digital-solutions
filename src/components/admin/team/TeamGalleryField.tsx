"use client";

import { ArrowDown, ArrowUp, ImagePlus, LoaderCircle, Plus, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { teamInputClass } from "./team-form-styles";

export type GalleryImageValue = {
  url: string;
  publicId?: string | null;
  alt?: string | null;
};

/**
 * Multi-image gallery editor for portfolio items. Emits a JSON array through a
 * single hidden input so the server schema can validate every entry.
 */
export function TeamGalleryField({
  name = "galleryImages",
  defaultValue = [],
  disabled = false,
}: {
  name?: string;
  defaultValue?: GalleryImageValue[];
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<GalleryImageValue[]>(
    defaultValue.map((item) => ({ url: item.url, publicId: item.publicId || "", alt: item.alt || "" })),
  );
  const [urlInput, setUrlInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const serialized = JSON.stringify(
    items.map((item) => ({
      url: item.url,
      publicId: item.publicId || null,
      alt: item.alt || null,
    })),
  );

  async function upload(files: FileList) {
    setBusy(true);
    setError(null);
    const uploaded: GalleryImageValue[] = [];
    try {
      for (const file of Array.from(files).slice(0, 12 - items.length)) {
        const data = new FormData();
        data.set("file", file);
        data.set("kind", "gallery");
        const response = await fetch("/api/admin/team/upload", {
          method: "POST",
          body: data,
          credentials: "same-origin",
        });
        const result = (await response.json()) as {
          ok: boolean;
          image?: { url: string; publicId: string };
          error?: string;
        };
        if (!response.ok || !result.ok || !result.image) {
          setError(result.error || "One image could not be uploaded.");
          continue;
        }
        uploaded.push({ url: result.image.url, publicId: result.image.publicId, alt: "" });
      }
      if (uploaded.length) {
        setItems((current) => [...current, ...uploaded].slice(0, 12));
      }
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function addDirectUrl() {
    const clean = urlInput.trim();
    if (!clean) return;
    if (!clean.startsWith("https://") && !(clean.startsWith("/") && !clean.startsWith("//"))) {
      setError("Enter a public https:// image URL.");
      return;
    }
    if (items.length >= 12) {
      setError("A gallery can contain up to 12 images.");
      return;
    }
    setItems((current) => [...current, { url: clean, publicId: "", alt: "" }]);
    setUrlInput("");
    setError(null);
  }

  function remove(index: number) {
    setItems((current) => current.filter((_, i) => i !== index));
  }

  function move(index: number, direction: -1 | 1) {
    setItems((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface-strong/40 p-4">
      <input type="hidden" name={name} value={serialized} disabled={disabled} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-muted">
          <ImagePlus className="size-4 text-accent" />
          Project gallery
        </p>
        <span className="text-xs text-muted">{items.length}/12 images</span>
      </div>

      <div className="mt-3 grid gap-3">
        {items.map((item, index) => (
          <div key={`${item.url}-${index}`} className="flex flex-wrap items-start gap-3 rounded-xl border border-border bg-background p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.url} alt={item.alt || `Gallery image ${index + 1}`} className="h-20 w-28 shrink-0 rounded-lg border border-border object-cover" />
            <div className="min-w-0 flex-1 grid gap-2">
              <input
                type="text"
                value={item.alt || ""}
                disabled={disabled}
                placeholder="Alt text (describe the image for accessibility)"
                aria-label={`Alt text for gallery image ${index + 1}`}
                onChange={(event) => {
                  const value = event.target.value;
                  setItems((current) => current.map((entry, i) => (i === index ? { ...entry, alt: value } : entry)));
                }}
                className={teamInputClass}
              />
              <p className="truncate text-[11px] text-muted">{item.url}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={disabled || index === 0}
                onClick={() => move(index, -1)}
                aria-label={`Move gallery image ${index + 1} up`}
                className="rounded-lg border border-border p-1.5 text-muted transition hover:text-primary disabled:opacity-40"
              >
                <ArrowUp className="size-3.5" />
              </button>
              <button
                type="button"
                disabled={disabled || index === items.length - 1}
                onClick={() => move(index, 1)}
                aria-label={`Move gallery image ${index + 1} down`}
                className="rounded-lg border border-border p-1.5 text-muted transition hover:text-primary disabled:opacity-40"
              >
                <ArrowDown className="size-3.5" />
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => remove(index)}
                aria-label={`Remove gallery image ${index + 1}`}
                className="rounded-lg border border-border p-1.5 text-muted transition hover:border-rose-400/50 hover:text-rose-400 disabled:opacity-40"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-primary transition hover:border-accent/50 ${disabled || busy || items.length >= 12 ? "pointer-events-none opacity-60" : ""}`}>
          {busy ? <LoaderCircle className="size-4 animate-spin text-accent" /> : <UploadCloud className="size-4 text-accent" />}
          {busy ? "Uploading…" : "Upload images"}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            className="sr-only"
            disabled={disabled || busy || items.length >= 12}
            onChange={(event) => {
              const files = event.target.files;
              if (files?.length) void upload(files);
            }}
          />
        </label>
        <div className="flex min-w-[14rem] flex-1 items-center gap-2">
          <input
            type="url"
            value={urlInput}
            disabled={disabled || busy || items.length >= 12}
            placeholder="Or paste an https:// image URL"
            onChange={(event) => { setUrlInput(event.target.value); setError(null); }}
            className={teamInputClass}
          />
          <button
            type="button"
            disabled={disabled || busy || items.length >= 12 || !urlInput.trim()}
            onClick={addDirectUrl}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-primary transition hover:border-accent/50 disabled:opacity-50"
          >
            <Plus className="size-3.5" /> Add
          </button>
        </div>
      </div>
      {error ? <p className="mt-2 text-xs font-semibold text-rose-400">{error}</p> : null}
      <p className="mt-2 text-xs text-muted">JPEG, PNG, WebP or AVIF · max 8 MB per image · up to 12 images.</p>
    </div>
  );
}
