import { getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { siteUrl } from "@/lib/env";
import type { Locale } from "@/lib/constants";
import type { MediaDTO } from "@/lib/types";
import { HighlightText } from "./HighlightText";
import { JsonLd } from "./JsonLd";
import { MediaImage } from "./MediaImage";

export type Crumb = { label: string; href?: string };

type Props = {
  locale: Locale;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  image?: MediaDTO | null;
  crumbs: Crumb[];
  children?: React.ReactNode;
};

/** Dark inner-page banner with breadcrumbs (and BreadcrumbList structured data). */
export async function PageHero({ locale, title, subtitle, eyebrow, image, crumbs, children }: Props) {
  const t = await getTranslations("public.breadcrumbs");
  const all: Crumb[] = [{ label: t("home"), href: "/" }, ...crumbs];
  const Sep = locale === "ar" ? ChevronLeft : ChevronRight;
  const base = siteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.href ? { item: `${base}/${locale}${c.href === "/" ? "" : c.href}` } : {}),
    })),
  };

  return (
    <section className="surface-dark relative overflow-hidden pb-16 pt-[calc(var(--header-h)+var(--topbar-h)+3.5rem)] md:pb-24">
      {image && (
        <>
          <MediaImage media={image} locale={locale} fill priority sizes="100vw" alt="" className="-z-20" imgClassName="opacity-40" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/80 to-ink/60" aria-hidden="true" />
        </>
      )}
      <div className="container-site">
        <nav aria-label={t("label")} className="mb-8">
          <ol className="flex flex-wrap items-center gap-2 text-sm text-white/60">
            {all.map((c, i) => (
              <li key={i} className="inline-flex items-center gap-2">
                {i > 0 && <Sep className="size-3.5 text-gold/70" aria-hidden="true" />}
                {c.href && i < all.length - 1 ? (
                  <Link href={c.href} className="hover:text-gold">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="text-white/90">
                    {c.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-3xl hero-anim">
          {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
          <h1 className="font-display text-[clamp(2.1rem,5vw,3.75rem)] font-bold leading-tight text-white">
            <HighlightText text={title} />
          </h1>
          {subtitle && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/70">{subtitle}</p>}
          {children}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" aria-hidden="true" />
      <JsonLd data={jsonLd} />
    </section>
  );
}
