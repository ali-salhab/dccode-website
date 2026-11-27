import { getStatistics } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { HomeSectionDTO } from "@/lib/types";
import { CountUp } from "../CountUp";
import { Icon } from "../Icon";
import { MediaImage } from "../MediaImage";
import { SectionHeader } from "../SectionHeader";

/** Only verified, published statistics are shown; the section hides itself otherwise. */
export async function StatsSection({ section, locale }: { section: HomeSectionDTO; locale: Locale }) {
  const stats = await getStatistics();
  if (stats.length === 0) return null;
  return (
    <section className="surface-dark relative overflow-hidden py-20 md:py-28" aria-label={tl(section.heading, locale) || undefined}>
      {section.image && (
        <>
          <MediaImage media={section.image} locale={locale} fill alt="" sizes="100vw" className="-z-20" imgClassName="opacity-25" />
          <div className="absolute inset-0 -z-10 bg-ink/70" aria-hidden="true" />
        </>
      )}
      <div className="container-site">
        {tl(section.heading, locale) && (
          <SectionHeader
            tone="light"
            eyebrow={tl(section.eyebrow, locale)}
            heading={tl(section.heading, locale)}
            description={tl(section.description, locale)}
            className="mb-14"
          />
        )}
        <dl className="grid grid-cols-2 gap-px bg-white/10 lg:grid-cols-4">
          {stats.map((s, i) => (
            <div
              key={s.id}
              data-reveal
              style={{ "--reveal-delay": `${i * 90}ms` } as React.CSSProperties}
              className="flex flex-col items-center bg-ink px-4 py-10 text-center"
            >
              {s.icon && <Icon name={s.icon} className="mb-4 size-7 text-gold/80" />}
              <dt className="order-3 mt-3 text-sm font-semibold text-white/70 md:text-base">{tl(s.label, locale)}</dt>
              <dd className="order-2 font-display text-[clamp(2.4rem,5vw,3.75rem)] font-bold leading-none text-gold" dir="ltr">
                {s.prefix}
                <CountUp value={s.value} locale={locale} />
                <span className="text-gold-light">{s.suffix}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
