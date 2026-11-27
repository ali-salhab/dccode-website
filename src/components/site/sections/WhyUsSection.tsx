import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { HomeSectionDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Icon } from "../Icon";
import { MediaImage } from "../MediaImage";
import { SectionHeader } from "../SectionHeader";
import { SectionShell } from "../SectionShell";

export function WhyUsSection({ section, locale }: { section: HomeSectionDTO; locale: Locale }) {
  const items = section.items.filter((i) => tl(i.title, locale));
  if (items.length === 0 && !tl(section.heading, locale)) return null;
  const dark = section.theme === "dark";
  return (
    <SectionShell theme={section.theme} alt labelledBy="whyus-heading">
      <div className="grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-32">
            <SectionHeader
              id="whyus-heading"
              align="start"
              tone={dark ? "light" : "dark"}
              eyebrow={tl(section.eyebrow, locale)}
              heading={tl(section.heading, locale)}
              description={tl(section.description, locale)}
            />
            {section.image && (
              <div data-reveal className="corners relative mt-10 hidden aspect-[4/3] overflow-hidden lg:block">
                <MediaImage media={section.image} locale={locale} fill sizes="400px" maxWidth={960} />
              </div>
            )}
          </div>
        </div>
        <ol className="grid gap-px overflow-hidden border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:col-span-8">
          {items.map((item, i) => (
            <li
              key={i}
              data-reveal
              style={{ "--reveal-delay": `${(i % 2) * 90}ms` } as React.CSSProperties}
              className={cn("group relative p-8 transition-colors duration-500", dark ? "bg-ink hover:bg-navy" : "bg-white hover:bg-paper")}
            >
              <span
                className="absolute end-6 top-6 font-display text-4xl font-bold text-ink/[0.07] tabular-nums transition-colors group-hover:text-gold/30"
                aria-hidden="true"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="inline-flex size-14 items-center justify-center border border-gold/40 text-gold transition-colors group-hover:bg-gold group-hover:text-ink">
                <Icon name={item.icon} className="size-6" />
              </span>
              <h3 className={cn("mt-6 text-xl font-bold", dark ? "text-white" : "text-ink")}>{tl(item.title, locale)}</h3>
              {tl(item.description, locale) && (
                <p className={cn("mt-3 leading-relaxed", dark ? "text-white/60" : "text-text/65")}>{tl(item.description, locale)}</p>
              )}
            </li>
          ))}
        </ol>
      </div>
    </SectionShell>
  );
}
