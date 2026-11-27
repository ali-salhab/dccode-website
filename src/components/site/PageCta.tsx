import { getHomeSections } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import type { HomeSectionDTO } from "@/lib/types";
import { ContactCtaSection } from "./sections/ContactCtaSection";

/** Reuses the homepage contact call-to-action on inner pages. */
export async function PageCta({ locale }: { locale: Locale }) {
  const sections = await getHomeSections(false);
  const cta: HomeSectionDTO =
    sections.find((s) => s.key === "contactCta") ?? {
      id: "cta",
      key: "contactCta",
      order: 99,
      visible: true,
      status: "published",
      theme: "dark",
      eyebrow: { ar: "", en: "" },
      heading: { ar: "", en: "" },
      description: { ar: "", en: "" },
      image: null,
      cta: { label: { ar: "", en: "" }, href: "/contact" },
      secondaryCta: { label: { ar: "", en: "" }, href: "" },
      items: [],
      limit: 0,
    };
  return <ContactCtaSection section={cta} locale={locale} />;
}
