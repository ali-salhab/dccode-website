import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";
import { ADMIN_LOCALE_COOKIE } from "@/lib/auth/cookie";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  let locale: string | undefined = await requestLocale;
  // Admin routes live outside the [locale] segment; their language comes from a cookie.
  if (!locale) locale = (await cookies()).get(ADMIN_LOCALE_COOKIE)?.value;
  if (!hasLocale(routing.locales, locale)) locale = routing.defaultLocale;

  return {
    locale,
    timeZone: "Asia/Damascus",
    messages: (await import(`../../messages/${locale}.json`)).default,
    onError(error) {
      if (process.env.NODE_ENV !== "production") console.warn("[i18n]", error.message);
    },
    getMessageFallback({ key, namespace }) {
      return [namespace, key].filter(Boolean).join(".");
    },
  };
});
