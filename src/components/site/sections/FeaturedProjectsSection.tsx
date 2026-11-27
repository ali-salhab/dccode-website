import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getProjects } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { HomeSectionDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ProjectCard } from "../cards";
import { SectionHeader } from "../SectionHeader";
import { SectionShell } from "../SectionShell";

export async function FeaturedProjectsSection({ section, locale, preview }: { section: HomeSectionDTO; locale: Locale; preview: boolean }) {
  const limit = section.limit || 5;
  const t = await getTranslations("public");
  // Featured projects come first; the list is topped up with the latest ones.
  const { items } = await getProjects({ pageSize: limit, preview });
  if (items.length === 0) return null;
  const mosaic = items.length >= 5;
  const dark = section.theme === "dark";
  const ctaLabel = tl(section.cta.label, locale);
  const [first, ...rest] = items;

  return (
    <SectionShell theme={section.theme} labelledBy="projects-heading">
      <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
        <SectionHeader
          id="projects-heading"
          align="start"
          tone={dark ? "light" : "dark"}
          eyebrow={tl(section.eyebrow, locale)}
          heading={tl(section.heading, locale) || t("projects.title")}
          description={tl(section.description, locale)}
        />
        {section.cta.href && ctaLabel && (
          <Link href={section.cta.href} className={cn("btn shrink-0", dark ? "btn-outline-light" : "btn-outline-dark")} data-reveal>
            {ctaLabel}
            <ArrowRight className="btn-arrow size-4" aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {first && (
          <div className={mosaic ? "md:row-span-2" : undefined}>
            <ProjectCard project={first} locale={locale} sampleLabel={t("common.sample")} large={mosaic} index={0} />
          </div>
        )}
        {rest.map((p, i) => (
          <ProjectCard key={p.id} project={p} locale={locale} sampleLabel={t("common.sample")} index={i + 1} />
        ))}
      </div>
    </SectionShell>
  );
}
