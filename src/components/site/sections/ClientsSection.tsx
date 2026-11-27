import { getClients } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { HomeSectionDTO } from "@/lib/types";
import { SectionHeader } from "../SectionHeader";
import { SectionShell } from "../SectionShell";
import { ClientsCarousel } from "./ClientsCarousel";

/** Hidden until real client logos are published. */
export async function ClientsSection({ section, locale }: { section: HomeSectionDTO; locale: Locale }) {
  const clients = await getClients();
  if (clients.length === 0) return null;
  return (
    <SectionShell theme={section.theme} alt labelledBy="clients-heading">
      <SectionHeader
        id="clients-heading"
        tone={section.theme === "dark" ? "light" : "dark"}
        eyebrow={tl(section.eyebrow, locale)}
        heading={tl(section.heading, locale)}
        description={tl(section.description, locale)}
        className="mb-12"
      />
      <ClientsCarousel clients={clients} locale={locale} />
    </SectionShell>
  );
}
