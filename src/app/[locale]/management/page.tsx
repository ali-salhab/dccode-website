import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Quote } from "lucide-react";
import { getManagementMessage, getPage } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { pageMetadata } from "@/lib/page-meta";
import { isPreview } from "@/lib/preview";
import { PageHero } from "@/components/site/PageHero";
import { MediaImage } from "@/components/site/MediaImage";
import { RichText, hasRichContent } from "@/components/site/RichText";
import { HighlightText } from "@/components/site/HighlightText";
import { PageCta } from "@/components/site/PageCta";

export async function generateMetadata({ params }: PageProps<"/[locale]/management">): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata("management", locale as Locale, "management");
}

export default async function ManagementPage({ params }: PageProps<"/[locale]/management">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const preview = await isPreview();
  const [pageDoc, msg, t] = await Promise.all([getPage("management", preview), getManagementMessage(preview), getTranslations("public")]);
  const title = tl(pageDoc?.title, locale) || t("pages.management");
  const name = msg ? tl(msg.name, locale) : "";
  const position = msg ? tl(msg.position, locale) : "";

  return (
    <>
      <PageHero locale={locale} title={title} subtitle={tl(pageDoc?.subtitle, locale)} image={pageDoc?.heroImage} crumbs={[{ label: title }]} />
      <section className="surface-light section-pad">
        <div className="container-site">
          {!msg ? (
            <p className="py-20 text-center text-lg text-text/60">{t("management.empty")}</p>
          ) : (
            <div className="grid gap-14 lg:grid-cols-12 lg:gap-20">
              {msg.portrait && (
                <aside className="lg:col-span-4">
                  <div className="relative lg:sticky lg:top-28" data-reveal>
                    <div className="absolute -bottom-5 -end-5 -z-10 h-full w-full border border-gold/40" aria-hidden="true" />
                    <div className="corners relative aspect-[4/5] overflow-hidden bg-ink">
                      <MediaImage media={msg.portrait} locale={locale} fill sizes="(min-width: 1024px) 400px, 100vw" priority />
                    </div>
                    {(name || position) && (
                      <div className="mt-8">
                        {name && <p className="text-xl font-bold text-ink">{name}</p>}
                        {position && <p className="mt-1 text-gold">{position}</p>}
                      </div>
                    )}
                  </div>
                </aside>
              )}
              <article className={msg.portrait ? "lg:col-span-8" : "mx-auto max-w-3xl lg:col-span-12"}>
                <Quote className="size-12 text-gold/30" aria-hidden="true" />
                <h2 className="mt-4 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-snug text-ink">
                  <HighlightText text={tl(msg.heading, locale)} />
                </h2>
                {hasRichContent(msg.message) ? (
                  <RichText content={msg.message} locale={locale} className="mt-8" />
                ) : (
                  tl(msg.excerpt, locale) && <p className="prose-site mt-8">{tl(msg.excerpt, locale)}</p>
                )}
                {msg.signature && (
                  <MediaImage media={msg.signature} locale={locale} sizes="200px" placeholder={false} imgClassName="mt-10 h-16 w-auto" />
                )}
                {!msg.portrait && (name || position) && (
                  <div className="mt-10 flex items-center gap-4">
                    <span className="h-px w-10 bg-gold" aria-hidden="true" />
                    <div>
                      {name && <p className="font-bold text-ink">{name}</p>}
                      {position && <p className="text-sm text-gold">{position}</p>}
                    </div>
                  </div>
                )}
              </article>
            </div>
          )}
        </div>
      </section>
      <PageCta locale={locale} />
    </>
  );
}
