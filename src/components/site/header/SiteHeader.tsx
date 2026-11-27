import { getNavigation, getSettings } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { HeaderClient } from "./HeaderClient";

export async function SiteHeader({ locale }: { locale: Locale }) {
  const [settings, items] = await Promise.all([getSettings(), getNavigation("header")]);
  return (
    <HeaderClient
      locale={locale}
      items={items}
      settings={{
        logo: settings.logo,
        logoAlt: settings.logoAlt,
        shortName: settings.shortName,
        companyName: settings.companyName,
        phones: settings.phones,
        email: settings.email,
        workingHours: settings.workingHours,
        socials: settings.socials,
        topBar: settings.topBar,
        quoteCta: settings.quoteCta,
      }}
    />
  );
}
