import type { CSSProperties } from "react";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { MediaDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  media: MediaDTO | null | undefined;
  locale: Locale;
  alt?: string;
  sizes?: string;
  className?: string;
  imgClassName?: string;
  /** Above-the-fold images load eagerly with high fetch priority. */
  priority?: boolean;
  /** Fill the positioned parent (object-fit: cover). */
  fill?: boolean;
  /** Cap the largest variant served (useful for cards). */
  maxWidth?: number;
  style?: CSSProperties;
  placeholder?: boolean;
};

function srcSet(media: MediaDTO, format: "avif" | "webp", maxWidth?: number) {
  return media.variants
    .filter((v) => v.format === format && (!maxWidth || v.width <= maxWidth))
    .map((v) => `${v.url} ${v.width}w`)
    .join(", ");
}

/**
 * Responsive <picture> using the pre-generated AVIF/WebP variants from our
 * Sharp pipeline. No runtime image optimisation is needed.
 */
export function MediaImage({
  media,
  locale,
  alt,
  sizes = "100vw",
  className,
  imgClassName,
  priority = false,
  fill = false,
  maxWidth,
  style,
  placeholder = true,
}: Props) {
  if (!media) return null;
  const avif = srcSet(media, "avif", maxWidth);
  const webp = srcSet(media, "webp", maxWidth);
  const fallback =
    media.variants.filter((v) => v.format === "webp" && (!maxWidth || v.width <= maxWidth)).at(-1)?.url ?? media.url;
  const altText = alt ?? tl(media.alt, locale);

  return (
    <picture className={cn(fill && "absolute inset-0 block", className)} style={style}>
      {avif && <source type="image/avif" srcSet={avif} sizes={sizes} />}
      {webp && <source type="image/webp" srcSet={webp} sizes={sizes} />}
      <img
        src={fallback}
        alt={altText}
        width={media.width}
        height={media.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding={priority ? "sync" : "async"}
        className={cn(fill && "h-full w-full object-cover", imgClassName)}
        style={
          placeholder && media.placeholder
            ? { backgroundImage: `url("${media.placeholder}")`, backgroundSize: "cover", backgroundPosition: "center" }
            : undefined
        }
      />
    </picture>
  );
}
