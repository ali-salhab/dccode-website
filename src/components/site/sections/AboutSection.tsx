import { getTranslations } from "next-intl/server";
import { ArrowRight, Eye, Target } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getPage } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { HomeSectionDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MediaImage } from "../MediaImage";
import { SectionHeader } from "../SectionHeader";
import { SectionShell } from "../SectionShell";

export async function AboutSection({ section, locale, preview }: { section: HomeSectionDTO; locale: Locale; preview: boolean }) {
  const [about, t] = await Promise.all([getPage("about", preview), getTranslations("public")]);
  const dark = section.theme === "dark";
  const image = section.image ?? about?.image ?? null;
  const description = tl(section.description, locale) || tl(about?.intro, locale);
  const cards = [
    { icon: Eye, title: t("about.vision"), text: tl(about?.vision, locale) },
    { icon: Target, title: t("about.mission"), text: tl(about?.mission, locale) },
  ].filter((c) => c.text);
  const ctaLabel = tl(section.cta.label, locale);
  const highlight = about?.highlight.value ? about.highlight : null;

  return (
    <SectionShell theme={section.theme} labelledBy="about-heading">
      <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-20">
        <div className="relative lg:col-span-5" data-reveal>
          <div className="absolute -inset-4 -z-10 border border-gold/30 lg:-inset-6" aria-hidden="true" />
          <div className="corners relative aspect-[4/5] overflow-hidden bg-ink">
            {image && (
              <MediaImage media={image} locale={locale} fill sizes="(min-width: 1024px) 480px, 100vw" maxWidth={1440} />
            )}
          </div>
          {highlight && (
            <div className="absolute -bottom-6 end-6 bg-gold px-6 py-5 text-ink shadow-2xl">
              <span className="block font-display text-4xl font-bold leading-none" dir="ltr">
                {highlight.value}
              </span>
              <span className="mt-1 block text-xs font-semibold">{tl(highlight.label, locale)}</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <SectionHeader
            id="about-heading"
            align="start"
            tone={dark ? "light" : "dark"}
            eyebrow={tl(section.eyebrow, locale) || t("about.eyebrow")}
            heading={tl(section.heading, locale) || tl(about?.title, locale)}
          />
          {description && (
            <p data-reveal className={cn("mt-6 text-lg leading-loose", dark ? "text-white/70" : "text-text/70")}>
              {description}
            </p>
          )}
          {cards.length > 0 && (
            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {cards.map((c, i) => (
                <div
                  key={c.title}
                  data-reveal
                  style={{ "--reveal-delay": `${i * 100}ms` } as React.CSSProperties}
                  className={cn(
                    "border p-6 transition-colors",
                    dark ? "border-white/10 bg-white/[0.03] hover:border-gold/40" : "border-ink/10 bg-paper hover:border-gold/50",
                  )}
                >
                  <c.icon className="size-7 text-gold" strokeWidth={1.5} aria-hidden="true" />
                  <h3 className={cn("mt-4 text-lg font-bold", dark ? "text-white" : "text-ink")}>{c.title}</h3>
                  <p className={cn("mt-2 text-sm leading-relaxed", dark ? "text-white/60" : "text-text/65")}>{c.text}</p>
                </div>
              ))}
            </div>
          )}
          {section.cta.href && ctaLabel && (
            <div data-reveal className="mt-10">
              <Link href={section.cta.href} className={cn("btn", dark ? "btn-outline-light" : "btn-outline-dark")}>
                {ctaLabel}
                <ArrowRight className="btn-arrow size-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </SectionShell>
  );
}
