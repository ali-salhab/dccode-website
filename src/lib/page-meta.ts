import "server-only";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getPage } from "@/lib/content/queries";
import type { Locale, PageKey } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { buildMetadata } from "@/lib/seo";

const PATHS: Record<PageKey, string> = {
  home: "",
  about: "/about",
  services: "/services",
  projects: "/projects",
  "previous-works": "/previous-works",
  management: "/management",
  contact: "/contact",
  privacy: "/privacy",
  terms: "/terms",
};

/** Metadata for a fixed CMS page, falling back to translated defaults. */
export async function pageMetadata(key: PageKey, locale: Locale, fallbackTitleKey?: string): Promise<Metadata> {
  const [page, t] = await Promise.all([getPage(key), getTranslations({ locale, namespace: "public.pages" })]);
  const title = tl(page?.seo.title, locale) || tl(page?.title, locale) || (fallbackTitleKey ? t(fallbackTitleKey) : undefined);
  return buildMetadata({
    locale,
    path: PATHS[key],
    title: key === "home" ? tl(page?.seo.title, locale) || undefined : title,
    description: tl(page?.seo.description, locale) || tl(page?.subtitle, locale) || undefined,
    image: page?.seo.image ?? page?.heroImage ?? null,
    noIndex: page?.seo.noIndex,
  });
}
