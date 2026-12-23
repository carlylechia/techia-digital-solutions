"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { getDictionary, getLocalizedHref, type Locale } from "@/content/site";
import { useTheme } from "@/components/theme/theme-provider";
import { cn } from "@/lib/utils";
import {
  logoAssets,
  logoIconThemeAssets,
  type BrandAsset,
  type LogoVariant,
} from "./logo-assets";

export type LogoSize = "sm" | "md" | "lg" | "xl";
export type LogoTheme = "light" | "dark" | "auto";

export type LogoProps = {
  variant?: LogoVariant;
  size?: LogoSize;
  theme?: LogoTheme;
  locale?: Locale;
  href?: string | null;
  className?: string;
  interactive?: boolean;
  priority?: boolean;
  decorative?: boolean;
  alt?: string;
};

function resolveThemeAsset(
  variant: LogoVariant,
  theme: Exclude<LogoTheme, "auto">,
): BrandAsset {
  // The logo pack includes transparent dark-surface alternates for the horizontal lockup and icon mark only.
  if (variant === "horizontal") {
    return theme === "dark"
      ? logoAssets.monochromeWhite
      : logoAssets.monochromeBlack;
  }

  if (variant === "icon") {
    return theme === "dark" ? logoIconThemeAssets.dark : logoAssets.icon;
  }

  return logoAssets[variant];
}

function LogoImage({
  asset,
  alt,
  priority,
  decorative,
}: {
  asset: BrandAsset;
  alt: string;
  priority: boolean;
  decorative: boolean;
}) {
  return (
    <Image
      src={asset.src}
      alt={alt}
      width={asset.width}
      height={asset.height}
      priority={priority}
      unoptimized
      draggable={false}
      aria-hidden={decorative || undefined}
      className="h-auto w-full object-contain"
    />
  );
}

export function Logo({
  variant = "horizontal",
  size = "md",
  theme = "auto",
  locale,
  href,
  className,
  interactive = false,
  priority = false,
  decorative = false,
  alt = "teChia Digital Solutions",
}: LogoProps) {
  const { resolvedTheme } = useTheme();
  const resolvedHref = decorative
    ? null
    : href === undefined
      ? locale
        ? getLocalizedHref(locale)
        : "/"
      : href;
  const homeLabel = locale
    ? getDictionary(locale).ui.logoHome
    : "teChia Digital Solutions home";
  const imageDecorative = decorative || Boolean(resolvedHref);
  const altText = imageDecorative ? "" : alt;
  const isAutoHorizontal = theme === "auto" && variant === "horizontal";
  const asset = useMemo(() => {
    const activeTheme = theme === "auto" ? resolvedTheme : theme;
    return resolveThemeAsset(variant, activeTheme);
  }, [resolvedTheme, theme, variant]);
  const lockupClassName = cn(
    "logo-lockup inline-flex shrink-0 items-center",
    `logo-lockup--${variant}`,
    `logo-lockup--${size}`,
    resolvedHref && interactive && "logo-lockup--interactive",
    className,
  );

  const content = (
    <span className="logo-media relative z-[1] block shrink-0">
      {isAutoHorizontal ? (
        <>
          <span className="block dark:hidden">
            <LogoImage
              asset={logoAssets.monochromeBlack}
              alt={altText}
              priority={priority}
              decorative={imageDecorative}
            />
          </span>
          <span className="hidden dark:block">
            <LogoImage
              asset={logoAssets.monochromeWhite}
              alt={altText}
              priority={priority}
              decorative={imageDecorative}
            />
          </span>
        </>
      ) : (
        <LogoImage
          asset={asset}
          alt={altText}
          priority={priority}
          decorative={imageDecorative}
        />
      )}
    </span>
  );

  if (!resolvedHref) {
    return (
      <span
        className={lockupClassName}
        aria-hidden={decorative || undefined}
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      href={resolvedHref}
      className={lockupClassName}
      aria-label={decorative ? undefined : homeLabel}
      aria-hidden={decorative || undefined}
    >
      {content}
    </Link>
  );
}
