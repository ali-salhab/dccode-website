import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Building2, CalendarCheck, CalendarDays, CircleDot, Info, MapPin, Maximize2, Tag } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getProjectBySlug, getProjects, getSettings } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { formatDate, formatNumber, tl } from "@/lib/i18n-utils";
import { isPreview } from "@/lib/preview";
import { richToPlainText } from "@/lib/richtext/schema";
import { absoluteUrl, buildMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/env";
import { PageHero } from "@/components/site/PageHero";
import { RichText } from "@/components/site/RichText";
import { LightboxGallery } from "@/components/site/Lightbox";
import { ProjectCard } from "@/components/site/cards";
import { JsonLd } from "@/components/site/JsonLd";
import { PageCta } from "@/components/site/PageCta";

export async function generateMetadata({ params }: PageProps<"/[locale]/projects/[slug]">): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = raw as Locale;
  const project = await getProjectBySlug(slug, await isPreview());
  if (!project) return {};
  return buildMetadata({
    locale,
    path: `/projects/${project.slug}`,
    title: tl(project.seo.title, locale) || tl(project.title, locale),
    description: tl(project.seo.description, locale) || tl(project.excerpt, locale) || richToPlainText(project.body.doc[locale], 200),
    image: project.seo.image ?? project.cover,
    noIndex: project.seo.noIndex || project.status !== "published" || project.isSample,
    type: "article",
  });
}

export default async function ProjectDetailPage({ params }: PageProps<"/[locale]/projects/[slug]">) {
  const { locale: raw, slug } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const preview = await isPreview();
  const [project, settings, t] = await Promise.all([getProjectBySlug(slug, preview), getSettings(), getTranslations("public")]);
  if (!project) notFound();

  const related = (
    await getProjects({ categoryId: project.category?.id, excludeId: project.id, pageSize: 3, preview })
  ).items;
  const title = tl(project.title, locale);
  const facts = [
    { icon: Tag, label: t("projects.category"), value: project.category ? tl(project.category.name, locale) : "" },
    { icon: MapPin, label: t("projects.location"), value: tl(project.location, locale) },
    { icon: Building2, label: t("projects.client"), value: project.client ? tl(project.client, locale) : "" },
    { icon: CircleDot, label: t("projects.status"), value: t(`projects.statuses.${project.projectStatus}`) },
    { icon: CalendarDays, label: t("projects.startDate"), value: formatDate(project.startDate, locale) },
    { icon: CalendarCheck, label: t("projects.completionDate"), value: formatDate(project.completionDate, locale) },
    {
      icon: Maximize2,
      label: t("projects.area"),
      value: project.area ? `${formatNumber(project.area, locale)} ${t("projects.areaUnit")}` : "",
    },
  ].filter((f) => f.value);
  const gallery = [project.cover, ...project.gallery]
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i)
    .map((m) => ({ id: m.id, image: m, title: tl(m.alt, locale) || title }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: title,
    description: tl(project.excerpt, locale) || richToPlainText(project.body.doc[locale], 300),
    url: `${siteUrl()}/${locale}/projects/${project.slug}`,
    ...(project.cover ? { image: absoluteUrl(project.cover.url) } : {}),
    creator: { "@type": "Organization", "@id": `${siteUrl()}/#organization`, name: tl(settings.companyName, locale) },
    ...(tl(project.location, locale) ? { locationCreated: { "@type": "Place", name: tl(project.location, locale) } } : {}),
  };

  return (
    <>
      <PageHero
        locale={locale}
        title={title}
        subtitle={tl(project.excerpt, locale)}
        image={project.cover}
        crumbs={[{ label: t("pages.projects"), href: "/projects" }, { label: title }]}
        eyebrow={project.category ? tl(project.category.name, locale) : undefined}
      />

      {project.isSample && (
        <div className="border-b border-gold/30 bg-gold/10">
          <p className="container-site flex items-center gap-3 py-4 text-sm text-ink">
            <Info className="size-4 shrink-0 text-gold-dark" aria-hidden="true" />
            {t("common.sampleNote")}
          </p>
        </div>
      )}

      <section className="surface-light section-pad">
        <div className="container-site grid gap-14 lg:grid-cols-12">
          <article className="lg:col-span-8">
            <RichText content={project.body} locale={locale} />
            {gallery.length > 0 && (
              <div className="mt-14">
                <h2 className="mb-6 font-display text-2xl font-bold text-ink">{t("projects.gallery")}</h2>
                <LightboxGallery
                  items={gallery}
                  locale={locale}
                  className="grid auto-rows-[190px] grid-cols-2 gap-3 md:auto-rows-[220px] md:grid-cols-3"
                  layout="feature-first"
                  sizes="(min-width: 1024px) 300px, 50vw"
                />
              </div>
            )}
          </article>
          <aside className="lg:col-span-4">
            <div className="corners border border-ink/10 bg-paper p-8 lg:sticky lg:top-28">
              <h2 className="text-xl font-bold text-ink">{t("projects.details")}</h2>
              <dl className="mt-6 divide-y divide-ink/10">
                {facts.map((f) => (
                  <div key={f.label} className="flex items-start gap-3 py-4">
                    <f.icon className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                    <dt className="w-32 shrink-0 text-sm text-text/55">{f.label}</dt>
                    <dd className="text-sm font-semibold text-ink">{f.value}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/contact" className="btn btn-gold mt-6 w-full">
                {t("nav.requestQuote")}
                <ArrowRight className="btn-arrow size-4" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="surface-light alt section-pad" aria-labelledby="related-projects">
          <div className="container-site">
            <h2 id="related-projects" className="mb-10 font-display text-3xl font-bold text-ink">
              {t("projects.related")}
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p, i) => (
                <ProjectCard key={p.id} project={p} locale={locale} sampleLabel={t("common.sample")} index={i} />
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
