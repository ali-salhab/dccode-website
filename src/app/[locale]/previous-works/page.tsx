import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCategories, getGalleryItems, getPage } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { pageMetadata } from "@/lib/page-meta";
import { isPreview } from "@/lib/preview";
import { PageHero } from "@/components/site/PageHero";
import { CategoryFilter } from "@/components/site/CategoryFilter";
import { LightboxGallery, type LightboxItem } from "@/components/site/Lightbox";
import { Pagination } from "@/components/site/Pagination";
import { PageCta } from "@/components/site/PageCta";

function param(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s && /^[a-z0-9-]{1,80}$/.test(s) ? s : undefined;
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/previous-works">): Promise<Metadata> {
  const { locale } = await params;
  const sp = await searchParams;
  const meta = await pageMetadata("previous-works", locale as Locale, "works");
  return param(sp.category) || sp.page ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default async function PreviousWorksPage({ params, searchParams }: PageProps<"/[locale]/previous-works">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const sp = await searchParams;
  const category = param(sp.category);
  const page = Math.max(1, Number(Array.isArray(sp.page) ? sp.page[0] : sp.page) || 1);
  const preview = await isPreview();
  const [pageDoc, categories, result, t] = await Promise.all([
    getPage("previous-works", preview),
    getCategories(),
    getGalleryItems({ categorySlug: category, page, pageSize: 24, preview }),
    getTranslations("public"),
  ]);
  const title = tl(pageDoc?.title, locale) || t("pages.works");
  const items: LightboxItem[] = result.items
    .filter((g) => g.image)
    .map((g) => ({
      id: g.id,
      image: g.image!,
      title: tl(g.title, locale),
      caption: [g.category ? tl(g.category.name, locale) : "", tl(g.location, locale), g.year ? String(g.year) : ""]
        .filter(Boolean)
        .join(" · "),
      badge: g.isSample ? t("common.sample") : undefined,
    }));

  return (
    <>
      <PageHero locale={locale} title={title} subtitle={tl(pageDoc?.subtitle, locale)} image={pageDoc?.heroImage} crumbs={[{ label: title }]} />
      <section className="surface-light section-pad">
        <div className="container-site">
          <CategoryFilter
            categories={categories}
            active={category}
            basePath="/previous-works"
            locale={locale}
            allLabel={t("common.all")}
            label={t("projects.filterLabel")}
          />
          {items.length === 0 ? (
            <p className="py-24 text-center text-lg text-text/60">{t("works.empty")}</p>
          ) : (
            <LightboxGallery
              items={items}
              locale={locale}
              className="mt-12 grid grid-flow-row-dense auto-rows-[200px] grid-cols-2 gap-3 md:auto-rows-[240px] md:grid-cols-3 lg:grid-cols-4 md:gap-4"
              layout="gallery"
            />
          )}
          <Pagination
            page={page}
            pages={result.pages}
            basePath="/previous-works"
            query={{ category }}
            locale={locale}
            labels={{ previous: t("common.previous"), next: t("common.next"), page: t("common.pagination") }}
          />
        </div>
      </section>
      <PageCta locale={locale} />
    </>
  );
}
