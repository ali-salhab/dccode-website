import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { HomeSectionDTO } from "@/lib/types";
import { isExternalHref } from "@/lib/href";
import { HighlightText } from "../HighlightText";
import { MediaImage } from "../MediaImage";
import { SocialIcon, whatsappLink } from "../SocialIcons";

export async function ContactCtaSection({ section, locale }: { section: HomeSectionDTO; locale: Locale }) {
  const [settings, t] = await Promise.all([getSettings(), getTranslations("public")]);
  const heading = tl(section.heading, locale) || t("cta.heading");
  const description = tl(section.description, locale) || t("cta.text");
  const primaryLabel = tl(section.cta.label, locale) || tl(settings.quoteCta.label, locale) || t("nav.requestQuote");
  const primaryHref = section.cta.href || settings.quoteCta.href || "/contact";
  const secondaryLabel = tl(section.secondaryCta.label, locale);
  const wa = whatsappLink(settings.whatsapp, tl(settings.contact.whatsappMessage, locale));

  return (
    <section className="surface-dark relative overflow-hidden py-24 md:py-32" aria-labelledby="cta-heading">
      {section.image && (
        <>
          <MediaImage media={section.image} locale={locale} fill alt="" sizes="100vw" className="-z-20" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/90 to-ink/60 rtl:bg-gradient-to-l" aria-hidden="true" />
        </>
      )}
      <div className="absolute inset-y-0 end-0 -z-10 hidden w-1/3 border-s border-gold/10 lg:block" aria-hidden="true" />
      <div className="container-site">
        <div className="max-w-3xl" data-reveal>
          {tl(section.eyebrow, locale) && <p className="eyebrow mb-5">{tl(section.eyebrow, locale)}</p>}
          <h2 id="cta-heading" className="font-display text-[clamp(2rem,4.4vw,3.5rem)] font-bold leading-tight text-white">
            <HighlightText text={heading} />
          </h2>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/70">{description}</p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link href={primaryHref} className="btn btn-gold">
              {primaryLabel}
              <ArrowRight className="btn-arrow size-4" aria-hidden="true" />
            </Link>
            {section.secondaryCta.href && secondaryLabel ? (
              isExternalHref(section.secondaryCta.href) ? (
                <a href={section.secondaryCta.href} target="_blank" rel="noopener noreferrer" className="btn btn-outline-light">
                  {secondaryLabel}
                </a>
              ) : (
                <Link href={section.secondaryCta.href} className="btn btn-outline-light">
                  {secondaryLabel}
                </Link>
              )
            ) : (
              wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-outline-light">
                  <SocialIcon network="whatsapp" className="size-4" />
                  {t("contact.whatsapp")}
                </a>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
