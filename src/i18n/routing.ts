import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ar", "en"],
  defaultLocale: "ar",
  localePrefix: "always",
  // The site language is chosen explicitly (default Arabic), not from the browser.
  localeDetection: false,
  // No locale cookie: public visitors receive no cookies at all.
  localeCookie: false,
  // hreflang links are emitted through page metadata instead.
  alternateLinks: false,
});

export type AppLocale = (typeof routing.locales)[number];
