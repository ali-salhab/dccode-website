import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { getHomeSections } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { pageMetadata } from "@/lib/page-meta";
import { isPreview } from "@/lib/preview";
import { HomeSections } from "@/components/site/sections/HomeSections";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata("home", locale as Locale);
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const preview = await isPreview();
  const sections = await getHomeSections(preview);
  return <HomeSections sections={sections} locale={locale} preview={preview} />;
}
