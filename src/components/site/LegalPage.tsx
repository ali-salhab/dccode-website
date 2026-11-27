import { getTranslations } from "next-intl/server";
import { getPage } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { formatDate, tl } from "@/lib/i18n-utils";
import { isPreview } from "@/lib/preview";
import { PageHero } from "./PageHero";
import { RichText, hasRichContent } from "./RichText";

export async function LegalPage({ pageKey, locale }: { pageKey: "privacy" | "terms"; locale: Locale }) {
  const preview = await isPreview();
  const [page, t] = await Promise.all([getPage(pageKey, preview), getTranslations("public")]);
  const title = tl(page?.title, locale) || t(`pages.${pageKey}`);
  return (
    <>
      <PageHero locale={locale} title={title} subtitle={tl(page?.subtitle, locale)} crumbs={[{ label: title }]} />
      <section className="surface-light section-pad">
        <div className="container-site max-w-3xl">
          {page && hasRichContent(page.body) ? (
            <RichText content={page.body} locale={locale} />
          ) : (
            <p className="text-text/60">{t("legal.empty")}</p>
          )}
          {page?.updatedAt && (
            <p className="mt-12 border-t border-ink/10 pt-6 text-sm text-text/50">
              {t("legal.lastUpdated")}: {formatDate(page.updatedAt, locale, { year: "numeric", month: "long", day: "numeric" })}
            </p>
          )}
        </div>
      </section>
    </>
  );
}
