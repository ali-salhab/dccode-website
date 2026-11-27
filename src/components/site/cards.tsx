import { ArrowUpRight, MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { ProjectCardDTO, ServiceCardDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";
import { MediaImage } from "./MediaImage";

export function ServiceCard({
  service,
  locale,
  tone = "light",
  readMore,
  index,
}: {
  service: ServiceCardDTO;
  locale: Locale;
  tone?: "light" | "dark";
  readMore: string;
  index?: number;
}) {
  const dark = tone === "dark";
  return (
    <article
      data-reveal
      style={index !== undefined ? ({ "--reveal-delay": `${(index % 3) * 90}ms` } as React.CSSProperties) : undefined}
      className={cn(
        "corners corners-hover zoom-media group relative flex flex-col border transition-colors duration-500",
        dark ? "border-white/10 bg-navy/40 hover:bg-navy/70" : "border-ink/10 bg-white hover:border-gold/40",
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-ink/80">
        {service.cover ? (
          <MediaImage
            media={service.cover}
            locale={locale}
            fill
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
            maxWidth={960}
            alt=""
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-navy to-ink" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" aria-hidden="true" />
        <span className="absolute bottom-0 start-6 inline-flex size-14 translate-y-1/2 items-center justify-center bg-gold text-ink shadow-xl">
          <Icon name={service.icon} className="size-6" />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6 pt-10">
        <h3 className={cn("text-xl font-bold", dark ? "text-white" : "text-ink")}>
          <Link href={`/services/${service.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {tl(service.title, locale)}
          </Link>
        </h3>
        {tl(service.excerpt, locale) && (
          <p className={cn("mt-3 line-clamp-3 text-[0.95rem] leading-relaxed", dark ? "text-white/65" : "text-text/65")}>
            {tl(service.excerpt, locale)}
          </p>
        )}
        <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-bold text-gold">
          {readMore}
          <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

export function ProjectCard({
  project,
  locale,
  sampleLabel,
  large = false,
  index,
}: {
  project: ProjectCardDTO;
  locale: Locale;
  sampleLabel: string;
  large?: boolean;
  index?: number;
}) {
  return (
    <article
      data-reveal
      style={index !== undefined ? ({ "--reveal-delay": `${(index % 3) * 90}ms` } as React.CSSProperties) : undefined}
      className={cn(
        "corners corners-hover zoom-media group relative overflow-hidden bg-ink",
        large ? "aspect-[4/5] md:aspect-auto md:h-full md:min-h-[520px]" : "aspect-[4/5]",
      )}
    >
      {project.cover && (
        <MediaImage
          media={project.cover}
          locale={locale}
          fill
          alt=""
          sizes={large ? "(min-width: 1024px) 640px, 100vw" : "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"}
          maxWidth={large ? 1440 : 960}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" aria-hidden="true" />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-5">
        {project.category ? (
          <span className="bg-gold px-3 py-1 text-xs font-bold text-ink">{tl(project.category.name, locale)}</span>
        ) : (
          <span />
        )}
        {project.isSample && (
          <span className="border border-white/30 bg-ink/60 px-2.5 py-1 text-[0.7rem] font-semibold text-white/85 backdrop-blur">
            {sampleLabel}
          </span>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 p-6">
        <h3 className={cn("font-bold text-white", large ? "font-display text-2xl md:text-3xl" : "text-xl")}>
          <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {tl(project.title, locale)}
          </Link>
        </h3>
        <div className="mt-3 flex items-center justify-between gap-4">
          {tl(project.location, locale) ? (
            <p className="inline-flex items-center gap-1.5 text-sm text-white/70">
              <MapPin className="size-3.5 text-gold" aria-hidden="true" />
              {tl(project.location, locale)}
            </p>
          ) : (
            <span />
          )}
          <span className="inline-flex size-10 items-center justify-center border border-white/25 text-white transition-colors group-hover:border-gold group-hover:bg-gold group-hover:text-ink">
            <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}
