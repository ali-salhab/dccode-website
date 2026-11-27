import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPage, getServices } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { pageMetadata } from "@/lib/page-meta";
import { isPreview } from "@/lib/preview";
import { PageHero } from "@/components/site/PageHero";
import { ServiceCard } from "@/components/site/cards";
import { RichText, hasRichContent } from "@/components/site/RichText";
import { PageCta } from "@/components/site/PageCta";

export async function generateMetadata({ params }: PageProps<"/[locale]/services">): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata("services", locale as Locale, "services");
}

export default async function ServicesPage({ params }: PageProps<"/[locale]/services">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const preview = await isPreview();
  const [page, services, t] = await Promise.all([getPage("services", preview), getServices(0, false, preview), getTranslations("public")]);
  const title = tl(page?.title, locale) || t("pages.services");

  return (
    <>
      <PageHero locale={locale} title={title} subtitle={tl(page?.subtitle, locale)} image={page?.heroImage} crumbs={[{ label: title }]} />
      <section className="surface-light section-pad">
        <div className="container-site">
          {page && hasRichContent(page.body) && (
            <div className="mx-auto mb-16 max-w-3xl text-center">
              <RichText content={page.body} locale={locale} />
            </div>
          )}
          {services.length === 0 ? (
            <p className="py-20 text-center text-lg text-text/60">{t("services.empty")}</p>
          ) : (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s, i) => (
                <ServiceCard key={s.id} service={s} locale={locale} readMore={t("common.readMore")} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>
      <PageCta locale={locale} />
    </>
  );
}
