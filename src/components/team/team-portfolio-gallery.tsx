"use client";

import { useState } from "react";
import { ChevronDown, Images } from "lucide-react";
import type { PublicTeamGalleryImage } from "@/lib/team/localize";
import { TeamImage } from "./team-image";

/**
 * Lazy project gallery: image elements are only mounted after the visitor
 * expands the gallery, so portfolio grids stay light until requested.
 */
export function TeamPortfolioGallery({
  images,
  label,
  title,
}: {
  images: PublicTeamGalleryImage[];
  label: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  if (!images.length) return null;

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3.5 py-2 text-xs font-semibold text-muted transition hover:border-accent/50 hover:text-primary"
      >
        <Images className="size-3.5 text-accent" aria-hidden="true" />
        {label} ({images.length})
        <ChevronDown className={`size-3.5 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image, index) => (
            <figure key={`${image.url}-${index}`} className="overflow-hidden rounded-2xl border border-border bg-surface-strong">
              <div className="relative aspect-[4/3]">
                <TeamImage
                  src={image.url}
                  alt={image.alt || `${title} — ${label} ${index + 1}`}
                  fill
                  sizes="(min-width: 1024px) 320px, (min-width: 640px) 45vw, 100vw"
                  className="object-cover"
                />
              </div>
              {image.alt ? (
                <figcaption className="px-3 py-2 text-xs text-muted">{image.alt}</figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      ) : null}
    </div>
  );
}
