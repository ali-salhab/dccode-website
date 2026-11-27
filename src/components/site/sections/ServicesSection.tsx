import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getServices } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { HomeSectionDTO } from "@/lib/types";
import { ServiceCard } from "../cards";
import { SectionHeader } from "../SectionHeader";
import { SectionShell } from "../SectionShell";

export async function ServicesSection({ section, locale, preview }: { section: HomeSectionDTO; locale: Locale; preview: boolean }) {
  const [services, t] = await Promise.all([getServices(section.limit || 6, true, preview), getTranslations("public")]);
  if (services.length === 0) return null;
  const dark = section.theme === "dark";
  const ctaLabel = tl(section.cta.label, locale);
  return (
    <SectionShell theme={section.theme} labelledBy="services-heading">
      <SectionHeader
        id="services-heading"
        tone={dark ? "light" : "dark"}
        eyebrow={tl(section.eyebrow, locale)}
        heading={tl(section.heading, locale) || t("services.title")}
        description={tl(section.description, locale)}
      />
      <div className="mt-16 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s, i) => (
          <ServiceCard key={s.id} service={s} locale={locale} tone={dark ? "dark" : "light"} readMore={t("common.readMore")} index={i} />
        ))}
      </div>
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
