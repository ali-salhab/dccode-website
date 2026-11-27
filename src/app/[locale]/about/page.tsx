import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Eye, Quote, Target } from "lucide-react";
import { getPage, getStatistics } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { pageMetadata } from "@/lib/page-meta";
import { isPreview } from "@/lib/preview";
import { PageHero } from "@/components/site/PageHero";
import { MediaImage } from "@/components/site/MediaImage";
import { SectionHeader } from "@/components/site/SectionHeader";
import { Icon } from "@/components/site/Icon";
import { RichText, hasRichContent } from "@/components/site/RichText";
import { CountUp } from "@/components/site/CountUp";
import { PageCta } from "@/components/site/PageCta";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata("about", locale as Locale, "about");
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const preview = await isPreview();
  const [page, stats, t] = await Promise.all([getPage("about", preview), getStatistics(), getTranslations("public")]);
  const title = tl(page?.title, locale) || t("pages.about");
  const intro = tl(page?.intro, locale);
  const philosophy = tl(page?.philosophy, locale);
  const vision = tl(page?.vision, locale);
  const mission = tl(page?.mission, locale);
  const values = (page?.values ?? []).filter((v) => tl(v.title, locale));

  return (
    <>
      <PageHero locale={locale} title={title} subtitle={tl(page?.subtitle, locale)} image={page?.heroImage} crumbs={[{ label: title }]} />

      {(intro || page?.image) && (
        <section className="surface-light section-pad">
          <div className="container-site grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
            <div data-reveal>
              <p className="eyebrow mb-4">{t("about.eyebrow")}</p>
              {intro && (
                <div className="space-y-5 text-lg leading-loose text-text/75">
                  {intro.split(/\n{2,}/).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              )}
              {philosophy && (
                <blockquote className="relative mt-10 border-s-2 border-gold bg-paper p-8">
                  <Quote className="absolute end-6 top-6 size-8 text-gold/25" aria-hidden="true" />
                  <p className="mb-2 text-sm font-bold text-gold">{t("about.philosophy")}</p>
                  <p className="text-xl leading-relaxed text-ink">{philosophy}</p>
                </blockquote>
              )}
            </div>
            {page?.image && (
              <div className="relative" data-reveal>
                <div className="absolute -inset-5 -z-10 border border-gold/30" aria-hidden="true" />
                <div className="corners relative aspect-[4/5] overflow-hidden">
                  <MediaImage media={page.image} locale={locale} fill sizes="(min-width: 1024px) 560px, 100vw" />
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {(vision || mission) && (
        <section className="surface-dark section-pad" aria-label={`${t("about.vision")} / ${t("about.mission")}`}>
          <div className="container-site grid gap-6 md:grid-cols-2">
            {[
              { icon: Eye, title: t("about.vision"), text: vision },
              { icon: Target, title: t("about.mission"), text: mission },
            ]
              .filter((c) => c.text)
              .map((c, i) => (
                <article
                  key={c.title}
                  data-reveal
                  style={{ "--reveal-delay": `${i * 100}ms` } as React.CSSProperties}
                  className="corners border border-white/10 bg-white/[0.03] p-10"
                >
                  <c.icon className="size-10 text-gold" strokeWidth={1.3} aria-hidden="true" />
                  <h2 className="mt-6 font-display text-2xl font-bold text-white">{c.title}</h2>
                  <p className="mt-4 text-lg leading-loose text-white/70">{c.text}</p>
                </article>
              ))}
          </div>
        </section>
      )}

      {values.length > 0 && (
        <section className="surface-light alt section-pad" aria-labelledby="values-heading">
          <div className="container-site">
            <SectionHeader id="values-heading" eyebrow={t("about.valuesEyebrow")} heading={t("about.values")} />
            <ul className="mt-14 grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-3">
              {values.map((v, i) => (
                <li key={i} data-reveal className="group bg-white p-8 transition-colors hover:bg-paper">
                  <span className="inline-flex size-12 items-center justify-center border border-gold/40 text-gold transition-colors group-hover:bg-gold group-hover:text-ink">
                    <Icon name={v.icon} className="size-5" />
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-ink">{tl(v.title, locale)}</h3>
                  {tl(v.description, locale) && <p className="mt-2 leading-relaxed text-text/65">{tl(v.description, locale)}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {page && hasRichContent(page.body) && (
        <section className="surface-light section-pad">
          <div className="container-site max-w-3xl">
            <RichText content={page.body} locale={locale} />
          </div>
        </section>
      )}

      {stats.length > 0 && (
        <section className="surface-dark py-16" aria-label={t("about.inNumbers")}>
          <dl className="container-site grid grid-cols-2 gap-px bg-white/10 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.id} className="flex flex-col items-center bg-ink px-4 py-10 text-center">
                <dt className="order-2 mt-3 text-sm font-semibold text-white/70">{tl(s.label, locale)}</dt>
                <dd className="order-1 font-display text-5xl font-bold text-gold" dir="ltr">
                  {s.prefix}
                  <CountUp value={s.value} locale={locale} />
                  {s.suffix}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <PageCta locale={locale} />
    </>
  );
}
