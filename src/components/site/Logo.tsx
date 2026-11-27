import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { SiteSettingsDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MediaImage } from "./MediaImage";

/** Geometric brand emblem used until a logo image is uploaded in the CMS. */
export function BrandEmblem({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-10", className)} aria-hidden="true">
      <rect x="1" y="1" width="46" height="46" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" />
      <path d="M1 14V1h13M47 34v13H34" fill="none" stroke="var(--brand-accent)" strokeWidth="2.5" />
      <path d="M13 13h9.5c6.4 0 11.5 4.9 11.5 11s-5.1 11-11.5 11H13V13Z" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="M19 19v10" stroke="var(--brand-accent)" strokeWidth="2.5" />
    </svg>
  );
}

type Props = {
  settings: Pick<SiteSettingsDTO, "logo" | "logoAlt" | "shortName" | "companyName">;
  locale: Locale;
  /** `light` = for dark backgrounds (uses the alternative logo when available). */
  tone?: "light" | "dark";
  className?: string;
  showName?: boolean;
};

export function Logo({ settings, locale, tone = "light", className, showName = true }: Props) {
  const image = tone === "light" ? (settings.logoAlt ?? settings.logo) : settings.logo;
  const name = tl(settings.companyName, locale);
  if (image) {
    return (
      <span className={cn("inline-flex items-center", className)}>
        <MediaImage
          media={image}
          locale={locale}
          alt={name}
          sizes="200px"
          maxWidth={480}
          priority
          placeholder={false}
          imgClassName="h-11 w-auto max-w-[190px] object-contain"
        />
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-3", tone === "light" ? "text-white" : "text-ink", className)}>
      <BrandEmblem />
      {showName && (
        <span className="flex flex-col leading-tight">
          <span className="font-display text-lg font-bold tracking-wide" dir="ltr">
            {settings.shortName}
          </span>
          <span className={cn("text-[0.7rem]", tone === "light" ? "text-white/60" : "text-ink/60")}>{name}</span>
        </span>
      )}
    </span>
  );
}
