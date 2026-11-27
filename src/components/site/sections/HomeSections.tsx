import type { ReactNode } from "react";
import type { Locale, SectionKey } from "@/lib/constants";
import type { HomeSectionDTO } from "@/lib/types";
import { AboutSection } from "./AboutSection";
import { CertificatesSection } from "./CertificatesSection";
import { ClientsSection } from "./ClientsSection";
import { ContactCtaSection } from "./ContactCtaSection";
import { FeaturedProjectsSection } from "./FeaturedProjectsSection";
import { HeroSection } from "./HeroSection";
import { ManagementSection } from "./ManagementSection";
import { PreviousWorksSection } from "./PreviousWorksSection";
import { ServicesSection } from "./ServicesSection";
import { StatsSection } from "./StatsSection";
import { WhyUsSection } from "./WhyUsSection";

type RenderArgs = { section: HomeSectionDTO; locale: Locale; preview: boolean };

/** Typed section registry: each CMS section key maps to exactly one component. */
const REGISTRY: Record<SectionKey, (args: RenderArgs) => ReactNode> = {
  hero: ({ locale, preview }) => (
    <>
      <HeroSection locale={locale} preview={preview} />
      <span id="after-hero" />
    </>
  ),
  about: (a) => <AboutSection {...a} />,
  services: (a) => <ServicesSection {...a} />,
  whyUs: ({ section, locale }) => <WhyUsSection section={section} locale={locale} />,
  stats: ({ section, locale }) => <StatsSection section={section} locale={locale} />,
  featuredProjects: (a) => <FeaturedProjectsSection {...a} />,
  previousWorks: (a) => <PreviousWorksSection {...a} />,
  clients: ({ section, locale }) => <ClientsSection section={section} locale={locale} />,
  certificates: ({ section, locale }) => <CertificatesSection section={section} locale={locale} />,
  management: (a) => <ManagementSection {...a} />,
  contactCta: ({ section, locale }) => <ContactCtaSection section={section} locale={locale} />,
};

export function HomeSections({ sections, locale, preview }: { sections: HomeSectionDTO[]; locale: Locale; preview: boolean }) {
  return (
    <>
      {sections.map((section) => {
        const render = REGISTRY[section.key];
        return render ? <div key={section.id}>{render({ section, locale, preview })}</div> : null;
      })}
    </>
  );
}
