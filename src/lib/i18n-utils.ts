import type { Locale } from "@/lib/constants";

export type Localized = { ar?: string | null; en?: string | null } | null | undefined;

/**
 * Returns the text for `locale`, falling back to the other language when a
 * translation is missing so visitors never see an empty heading.
 */
export function tl(text: Localized, locale: Locale): string {
  if (!text) return "";
  const primary = text[locale]?.trim();
  if (primary) return primary;
  const other = locale === "ar" ? "en" : "ar";
  return text[other]?.trim() ?? "";
}

/** True when the value only exists in the fallback language. */
export function isFallback(text: Localized, locale: Locale): boolean {
  if (!text) return false;
  return !text[locale]?.trim() && Boolean(text[locale === "ar" ? "en" : "ar"]?.trim());
}

export function dirOf(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

export function otherLocale(locale: Locale): Locale {
  return locale === "ar" ? "en" : "ar";
}

export function ogLocale(locale: Locale): string {
  return locale === "ar" ? "ar_SY" : "en_US";
}

export function formatDate(value: string | Date | null | undefined, locale: Locale, opts?: Intl.DateTimeFormatOptions) {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SY" : "en-GB", opts ?? { year: "numeric", month: "long" }).format(d);
}

export function formatNumber(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-SY" : "en-US").format(value);
}
