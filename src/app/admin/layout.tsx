import "../globals.css";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { fontVariables } from "@/lib/fonts";
import { dirOf } from "@/lib/i18n-utils";
import type { Locale } from "@/lib/constants";
import { AdminProviders } from "@/components/admin/providers";
import { THEME_INIT_SCRIPT } from "@/components/admin/theme";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { template: "%s · CMS", default: "CMS" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  icons: { icon: [{ url: "/brand-icon.svg", type: "image/svg+xml" }] },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  const locale = (await getLocale()) as Locale;
  const messages = await getMessages();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const dir = dirOf(locale);
  return (
    <html lang={locale} dir={dir} className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Applies the saved light/dark theme before first paint. */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased [--font-display-family:var(--font-body)]">
        <NextIntlClientProvider messages={messages}>
          <AdminProviders dir={dir}>
            {children}
          </AdminProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
