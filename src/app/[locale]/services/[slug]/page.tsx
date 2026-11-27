import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getServiceBySlug, getServices, getSettings } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { isPreview } from "@/lib/preview";
import { richToPlainText } from "@/lib/richtext/schema";
import { absoluteUrl, buildMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/env";
import { PageHero } from "@/components/site/PageHero";
import { RichText } from "@/components/site/RichText";
import { LightboxGallery } from "@/components/site/Lightbox";
import { ServiceCard } from "@/components/site/cards";
import { JsonLd } from "@/components/site/JsonLd";
import { Icon } from "@/components/site/Icon";
import { PageCta } from "@/components/site/PageCta";

export async function generateMetadata({ params }: PageProps<"/[locale]/services/[slug]">): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = raw as Locale;
  const service = await getServiceBySlug(slug, await isPreview());
  if (!service) return {};
  return buildMetadata({
    locale,
    path: `/services/${service.slug}`,
    title: tl(service.seo.title, locale) || tl(service.title, locale),
    description:
      tl(service.seo.description, locale) ||
      tl(service.excerpt, locale) ||
      richToPlainText(service.body.doc[locale], 200),
    image: service.seo.image ?? service.cover,
    noIndex: service.seo.noIndex || service.status !== "published",
    type: "article",
  });
}

export default async function ServiceDetailPage({ params }: PageProps<"/[locale]/services/[slug]">) {
  const { locale: raw, slug } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const preview = await isPreview();
  const [service, all, settings, t] = await Promise.all([
    getServiceBySlug(slug, preview),
    getServices(0, false, preview),
    getSettings(),
    getTranslations("public"),
  ]);
  if (!service) notFound();

  const title = tl(service.title, locale);
  const related = all.filter((s) => s.id !== service.id).slice(0, 3);
  const features = service.features.map((f) => tl(f, locale)).filter(Boolean);
  const gallery = service.gallery.map((m) => ({ id: m.id, image: m, title: tl(m.alt, locale) || title }));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: title,
    description: tl(service.excerpt, locale) || richToPlainText(service.body.doc[locale], 300),
    url: `${siteUrl()}/${locale}/services/${service.slug}`,
    ...(service.cover ? { image: absoluteUrl(service.cover.url) } : {}),
    serviceType: title,
    areaServed: { "@type": "Country", name: locale === "ar" ? "سوريا" : "Syria" },
    provider: { "@type": "Organization", "@id": `${siteUrl()}/#organization`, name: tl(settings.companyName, locale) },
  };

  return (
    <>
      <PageHero
        locale={locale}
        title={title}
        subtitle={tl(service.excerpt, locale)}
        image={service.cover}
        crumbs={[{ label: t("pages.services"), href: "/services" }, { label: title }]}
      />

      <section className="surface-light section-pad">
        <div className="container-site grid gap-14 lg:grid-cols-12">
          <article className="lg:col-span-8">
            <RichText content={service.body} locale={locale} />
            {gallery.length > 0 && (
              <div className="mt-14">
                <h2 className="mb-6 font-display text-2xl font-bold text-ink">{t("services.gallery")}</h2>
                <LightboxGallery
                  items={gallery}
                  locale={locale}
                  className="grid auto-rows-[200px] grid-cols-2 gap-3 md:grid-cols-3"
                  sizes="(min-width: 1024px) 260px, 50vw"
                />
              </div>
            )}
          </article>

          <aside className="space-y-6 lg:col-span-4">
            <div className="corners border border-ink/10 bg-paper p-8 lg:sticky lg:top-28">
              <span className="inline-flex size-14 items-center justify-center bg-ink text-gold">
                <Icon name={service.icon} className="size-6" />
              </span>
              {features.length > 0 && (
                <>
                  <h2 className="mt-6 text-xl font-bold text-ink">{t("services.features")}</h2>
                  <ul className="mt-5 space-y-3">
                    {features.map((f, i) => (
                      <li key={i} className="flex gap-3 text-text/80">
                        <CheckCircle2 className="mt-1 size-4 shrink-0 text-gold" aria-hidden="true" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <div className="mt-8 border-t border-ink/10 pt-6">
                <p className="text-lg font-bold text-ink">{t("services.ctaTitle")}</p>
                <p className="mt-2 text-sm text-text/65">{t("services.ctaText")}</p>
                <Link href={`/contact?service=${service.id}`} className="btn btn-gold mt-5 w-full">
                  {t("nav.requestQuote")}
                  <ArrowRight className="btn-arrow size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="surface-light alt section-pad" aria-labelledby="related-heading">
          <div className="container-site">
            <h2 id="related-heading" className="mb-10 font-display text-3xl font-bold text-ink">
              {t("services.related")}
            </h2>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((s, i) => (
                <ServiceCard key={s.id} service={s} locale={locale} readMore={t("common.readMore")} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}

      <PageCta locale={locale} />
      <JsonLd data={jsonLd} />
    </>
  );
}
