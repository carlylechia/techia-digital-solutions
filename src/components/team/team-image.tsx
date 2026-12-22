import Image from "next/image";

const NEXT_IMAGE_HOSTS = new Set([
  "res.cloudinary.com",
  "techiadigital.com",
  "www.techiadigital.com",
]);

function canUseNextImage(src: string) {
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    const url = new URL(src);
    return url.protocol === "https:" && NEXT_IMAGE_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

/**
 * Renders an optimized next/image for allowlisted hosts (Cloudinary + teChia)
 * and falls back to a plain lazy <img> for other trusted https image URLs.
 * Inputs are already validated by the team image URL validators.
 */
export function TeamImage({
  src,
  alt,
  fill = false,
  width = 640,
  height = 800,
  sizes,
  priority = false,
  className,
}: {
  src: string;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  if (canUseNextImage(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        fill={fill}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        sizes={sizes}
        priority={priority}
        className={className}
      />
    );
  }

  return (
    // Plain img fallback for external https hosts outside the Next Image allowlist.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={className}
      style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%" } : undefined}
    />
  );
}
