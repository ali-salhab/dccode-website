import "../globals.css";
import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { draftMode } from "next/headers";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { getSettings } from "@/lib/content/queries";
import { fontVariables } from "@/lib/fonts";
import { dirOf } from "@/lib/i18n-utils";
import { buildMetadata, organizationJsonLd } from "@/lib/seo";
import type { Locale } from "@/lib/constants";
import { SiteHeader } from "@/components/site/header/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { RevealObserver } from "@/components/site/RevealObserver";
import { JsonLd } from "@/components/site/JsonLd";
import { PreviewBanner } from "@/components/site/PreviewBanner";

// Content comes from MongoDB at request time (cached per tag); nothing is
// prerendered at build time, so CI builds never need a database.
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#081321",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const settings = await getSettings();
  const base = await buildMetadata({ locale, path: "", settings });
  return {
    ...base,
    icons: settings.favicon
      ? { icon: [{ url: settings.favicon.url }], apple: [{ url: settings.favicon.url }] }
      : { icon: [{ url: "/brand-icon.svg", type: "image/svg+xml" }, { url: "/favicon.ico" }] },
    formatDetection: { telephone: false },
  };
}

function brandStyle(colors: { primary: string; secondary: string; accent: string }): CSSProperties {
  const hex = /^#[0-9a-fA-F]{6}$/;
  return {
    ...(hex.test(colors.primary) ? { "--brand-primary": colors.primary } : {}),
    ...(hex.test(colors.secondary) ? { "--brand-secondary": colors.secondary } : {}),
    ...(hex.test(colors.accent) ? { "--brand-accent": colors.accent } : {}),
  } as CSSProperties;
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale: raw } = await params;
  if (!hasLocale(routing.locales, raw)) notFound();
  const locale = raw as Locale;
  setRequestLocale(locale);

  const [settings, messages, draft, t] = await Promise.all([
    getSettings(),
    getMessages(),
    draftMode(),
    getTranslations("public.nav"),
  ]);
  // Only ship the strings public client components need.
  const clientMessages = { public: messages.public, validation: messages.validation };

  return (
    <html lang={locale} dir={dirOf(locale)} className={fontVariables} suppressHydrationWarning>
      <body className="site min-h-screen" style={brandStyle(settings.colors)} id="top">
        <NextIntlClientProvider messages={clientMessages}>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:bg-gold focus:px-4 focus:py-2 focus:text-ink"
          >
            {t("skipToContent")}
          </a>
          <SiteHeader locale={locale} />
          <main id="main">{children}</main>
          <SiteFooter locale={locale} />
          <WhatsAppFloat locale={locale} />
          <RevealObserver />
          {draft.isEnabled && <PreviewBanner />}
        </NextIntlClientProvider>
        <JsonLd data={organizationJsonLd(settings, locale)} />
      </body>
    </html>
  );
}
