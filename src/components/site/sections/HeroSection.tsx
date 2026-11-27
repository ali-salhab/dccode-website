import { getHeroSlides, getSettings } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import type { HeroSlideDTO } from "@/lib/types";
import { HeroSlider } from "../hero/HeroSlider";

export async function HeroSection({ locale, preview }: { locale: Locale; preview: boolean }) {
  const [slides, settings] = await Promise.all([getHeroSlides(preview), getSettings()]);
  const list: HeroSlideDTO[] =
    slides.length > 0
      ? slides
      : [
          {
            // Fallback while no slide is published: company name and tagline from settings.
            id: "fallback",
            image: null,
            eyebrow: settings.tagline,
            heading: settings.companyName,
            description: settings.seo.description,
            primaryCta: { label: { ar: "خدماتنا", en: "Our Services" }, href: "/services" },
            secondaryCta: { label: { ar: "تواصل معنا", en: "Contact Us" }, href: "/contact" },
            overlayOpacity: null,
          },
        ];
  return <HeroSlider slides={list} settings={settings.hero} locale={locale} />;
}
