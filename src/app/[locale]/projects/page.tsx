import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCategories, getPage, getProjects } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { pageMetadata } from "@/lib/page-meta";
import { isPreview } from "@/lib/preview";
import { PageHero } from "@/components/site/PageHero";
import { CategoryFilter } from "@/components/site/CategoryFilter";
import { ProjectCard } from "@/components/site/cards";
import { Pagination } from "@/components/site/Pagination";
import { PageCta } from "@/components/site/PageCta";

function param(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s && /^[a-z0-9-]{1,80}$/.test(s) ? s : undefined;
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/projects">): Promise<Metadata> {
  const { locale } = await params;
  const sp = await searchParams;
  const meta = await pageMetadata("projects", locale as Locale, "projects");
  // Filtered / paginated variants canonicalise to the main listing.
  return param(sp.category) || sp.page ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default async function ProjectsPage({ params, searchParams }: PageProps<"/[locale]/projects">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const sp = await searchParams;
  const category = param(sp.category);
  const page = Math.max(1, Number(Array.isArray(sp.page) ? sp.page[0] : sp.page) || 1);
  const preview = await isPreview();
  const [pageDoc, categories, result, t] = await Promise.all([
    getPage("projects", preview),
    getCategories(),
    getProjects({ categorySlug: category, page, preview }),
    getTranslations("public"),
  ]);
  const title = tl(pageDoc?.title, locale) || t("pages.projects");

  return (
    <>
      <PageHero locale={locale} title={title} subtitle={tl(pageDoc?.subtitle, locale)} image={pageDoc?.heroImage} crumbs={[{ label: title }]} />
      <section className="surface-light section-pad">
        <div className="container-site">
          <CategoryFilter
            categories={categories}
            active={category}
            basePath="/projects"
            locale={locale}
            allLabel={t("common.all")}
            label={t("projects.filterLabel")}
          />
          {result.items.length === 0 ? (
            <p className="py-24 text-center text-lg text-text/60">{t("projects.empty")}</p>
          ) : (
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {result.items.map((p, i) => (
                <ProjectCard key={p.id} project={p} locale={locale} sampleLabel={t("common.sample")} index={i} />
              ))}
            </div>
          )}
          <Pagination
            page={page}
            pages={result.pages}
            basePath="/projects"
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
