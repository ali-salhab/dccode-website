import type { MetadataRoute } from "next";
import { getSettings, getSitemapEntries } from "@/lib/content/queries";
import { siteUrl } from "@/lib/env";
import type { PageKey } from "@/lib/constants";

export const dynamic = "force-dynamic";

const STATIC: { key: PageKey; path: string; priority: number; freq: "weekly" | "monthly" | "yearly" }[] = [
  { key: "home", path: "", priority: 1, freq: "weekly" },
  { key: "about", path: "/about", priority: 0.8, freq: "monthly" },
  { key: "services", path: "/services", priority: 0.9, freq: "weekly" },
  { key: "projects", path: "/projects", priority: 0.9, freq: "weekly" },
  { key: "previous-works", path: "/previous-works", priority: 0.7, freq: "monthly" },
  { key: "management", path: "/management", priority: 0.5, freq: "yearly" },
  { key: "contact", path: "/contact", priority: 0.8, freq: "yearly" },
  { key: "privacy", path: "/privacy", priority: 0.2, freq: "yearly" },
  { key: "terms", path: "/terms", priority: 0.2, freq: "yearly" },
];

/** Only published, indexable content appears here. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  let entries: Awaited<ReturnType<typeof getSitemapEntries>> = { services: [], projects: [], pages: [] };
  try {
    entries = await getSitemapEntries();
  } catch (err) {
    console.error("[sitemap] database unavailable", err);
  }
  const settings = await getSettings();
  const both = (path: string, lastModified?: string | null, changeFrequency?: MetadataRoute.Sitemap[number]["changeFrequency"], priority?: number) =>
    (["ar", "en"] as const).map((locale) => ({
      url: `${base}/${locale}${path}`,
      lastModified: lastModified ? new Date(lastModified) : undefined,
      changeFrequency,
      priority: locale === settings.defaultLocale ? priority : priority ? Math.max(priority - 0.1, 0.1) : undefined,
      alternates: { languages: { ar: `${base}/ar${path}`, en: `${base}/en${path}` } },
    }));

  const pageUpdated = new Map(entries.pages.map((p) => [p.key, p.updatedAt]));
  const noIndexKeys = new Set<string>(entries.pages.filter((p) => p.noIndex).map((p) => p.key));
  return [
    ...STATIC.filter((s) => !noIndexKeys.has(s.key)).flatMap((s) => both(s.path, pageUpdated.get(s.key), s.freq, s.priority)),
    ...entries.services.flatMap((s) => both(`/services/${s.slug}`, s.updatedAt, "monthly", 0.7)),
    ...entries.projects.flatMap((p) => both(`/projects/${p.slug}`, p.updatedAt, "monthly", 0.6)),
  ];
}
