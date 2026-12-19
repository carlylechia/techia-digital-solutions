import Image from "next/image";
import { cn } from "@/lib/utils";

const sizeMap = {
  xs: { box: "size-7 text-[10px]", px: 28 },
  sm: { box: "size-9 text-xs", px: 36 },
  md: { box: "size-11 text-sm", px: 44 },
  lg: { box: "size-14 text-base", px: 56 },
  xl: { box: "size-24 text-2xl", px: 96 },
  hero: { box: "size-28 text-3xl sm:size-32 sm:text-4xl", px: 128 },
} as const;

export type AdminAvatarSize = keyof typeof sizeMap;

export function adminInitials(name?: string | null, email?: string | null) {
  const source = (name || "").trim() || (email || "").split("@")[0] || "A";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const initials = (parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : source.slice(0, 2)).toUpperCase();
  return initials || "A";
}

export function AdminAvatar({
  name,
  email,
  src,
  size = "md",
  className,
  ring = true,
}: {
  name?: string | null;
  email?: string | null;
  src?: string | null;
  size?: AdminAvatarSize;
  className?: string;
  ring?: boolean;
}) {
  const dims = sizeMap[size];
  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-accent via-accent-2 to-emerald-400 font-bold text-[#001018] shadow-[0_8px_24px_-8px_rgba(34,211,238,0.55)]",
        ring && "ring-2 ring-background/80 ring-offset-2 ring-offset-accent/20",
        dims.box,
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={name ? `${name} profile photo` : "Admin profile photo"}
          width={dims.px}
          height={dims.px}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="select-none leading-none tracking-tight">
          {adminInitials(name, email)}
        </span>
      )}
    </span>
  );
}
