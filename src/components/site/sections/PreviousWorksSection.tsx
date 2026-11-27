import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getGalleryItems } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { HomeSectionDTO } from "@/lib/types";
import { LightboxGallery, type LightboxItem } from "../Lightbox";
import { SectionHeader } from "../SectionHeader";
import { SectionShell } from "../SectionShell";

export async function PreviousWorksSection({ section, locale, preview }: { section: HomeSectionDTO; locale: Locale; preview: boolean }) {
  const [{ items }, t] = await Promise.all([
    getGalleryItems({ pageSize: section.limit || 8, preview }),
    getTranslations("public"),
  ]);
  const gallery: LightboxItem[] = items
    .filter((g) => g.image)
    .map((g) => ({
      id: g.id,
      image: g.image!,
      title: tl(g.title, locale),
      caption: [g.category ? tl(g.category.name, locale) : "", tl(g.location, locale)].filter(Boolean).join(" · "),
      badge: g.isSample ? t("common.sample") : undefined,
    }));
  if (gallery.length === 0) return null;
  const dark = section.theme === "dark";
  const ctaLabel = tl(section.cta.label, locale);

  return (
    <SectionShell theme={section.theme} labelledBy="works-heading">
      <SectionHeader
        id="works-heading"
        tone={dark ? "light" : "dark"}
        eyebrow={tl(section.eyebrow, locale)}
        heading={tl(section.heading, locale) || t("works.title")}
        description={tl(section.description, locale)}
      />
      <LightboxGallery
        items={gallery}
        locale={locale}
        className="mt-14 grid grid-flow-row-dense auto-rows-[220px] grid-cols-2 gap-3 md:auto-rows-[260px] md:grid-cols-4 md:gap-4"
        layout="mosaic"
      />
      {section.cta.href && ctaLabel && (
        <div className="mt-14 text-center" data-reveal>
          <Link href={section.cta.href} className={dark ? "btn btn-outline-light" : "btn btn-outline-dark"}>
            {ctaLabel}
            <ArrowRight className="btn-arrow size-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </SectionShell>
  );
}
