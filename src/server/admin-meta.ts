import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/** Localized <title> for admin pages: `export const generateMetadata = adminTitle("services")`. */
export function adminTitle(navKey: string) {
  return async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("admin.nav");
    return { title: t.has(navKey) ? t(navKey) : navKey };
  };
}
