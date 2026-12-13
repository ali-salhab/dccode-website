import "server-only";
import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { getSettings } from "@/lib/content/queries";
import { siteUrl } from "@/lib/env";
import type { Locale } from "@/lib/constants";
import { ogLocale, tl } from "@/lib/i18n-utils";
import type { MediaDTO, SiteSettingsDTO } from "@/lib/types";
import { stripHighlight } from "@/components/site/HighlightText";

export function absoluteUrl(path: string): string {
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Social preview image URL: a 1200×630 JPEG crop of a media item, or the generated brand card. */
export function ogImageUrl(media: MediaDTO | null | undefined, locale: Locale): string {
  if (media) return absoluteUrl(`/api/og?media=${media.id}&v=${encodeURIComponent(media.url.split("?")[0]!.slice(-12))}`);
  return absoluteUrl(`/api/og?locale=${locale}`);
}

type BuildArgs = {
  locale: Locale;
  /** Path without the locale prefix, e.g. "/services/concrete". "" for home. */
  path: string;
  title?: string;
  description?: string;
  image?: MediaDTO | null;
  noIndex?: boolean;
  type?: "website" | "article";
  settings?: SiteSettingsDTO;
};

export async function buildMetadata({ locale, path, title, description, image, noIndex, type = "website", settings }: BuildArgs): Promise<Metadata> {
  const s = settings ?? (await getSettings());
  const { isEnabled: preview } = await draftMode();
  const company = tl(s.companyName, locale);
  const pageTitle = title ? stripHighlight(title) : "";
  const fullTitle = pageTitle ? `${pageTitle} | ${company}` : tl(s.seo.title, locale) || company;
  const desc = (description || tl(s.seo.description, locale)).slice(0, 300);
  const base = siteUrl();
  const p = path === "/" ? "" : path;
  const url = `${base}/${locale}${p}`;
  const img = ogImageUrl(image ?? s.seo.image, locale);

  return {
    metadataBase: new URL(base),
    title: { absolute: fullTitle },
    description: desc,
    keywords: tl(s.seo.keywords, locale) || undefined,
    applicationName: company,
    alternates: {
      canonical: url,
      languages: {
        ar: `${base}/ar${p}`,
        en: `${base}/en${p}`,
        "x-default": `${base}/${s.defaultLocale}${p}`,
      },
    },
    openGraph: {
      type,
      siteName: company,
      title: fullTitle,
      description: desc,
      url,
      locale: ogLocale(locale),
      alternateLocale: [ogLocale(locale === "ar" ? "en" : "ar")],
      images: [{ url: img, width: 1200, height: 630, alt: pageTitle || company }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: desc, images: [img] },
    robots: noIndex || preview ? { index: false, follow: false, nocache: true } : { index: true, follow: true },
  };
}

/** Organization + construction business structured data (no ratings or reviews are fabricated). */
export function organizationJsonLd(s: SiteSettingsDTO, locale: Locale) {
  const base = siteUrl();
  const logo = s.logo ?? s.logoAlt;
  const sameAs = Object.values(s.socials).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "GeneralContractor"],
    "@id": `${base}/#organization`,
    name: tl(s.companyName, locale),
    alternateName: [s.shortName, tl(s.companyName, locale === "ar" ? "en" : "ar")].filter(Boolean),
    url: `${base}/${locale}`,
    ...(logo ? { logo: absoluteUrl(logo.url), image: absoluteUrl(logo.url) } : {}),
    ...(tl(s.seo.description, locale) ? { description: tl(s.seo.description, locale) } : {}),
    ...(s.email ? { email: s.email } : {}),
    ...(s.phones[0] ? { telephone: s.phones[0].number } : {}),
    ...(tl(s.address, locale)
      ? { address: { "@type": "PostalAddress", streetAddress: tl(s.address, locale), addressCountry: "SY" } }
      : {}),
    areaServed: { "@type": "Country", name: locale === "ar" ? "سوريا" : "Syria" },
    ...(sameAs.length ? { sameAs } : {}),
  };
}
