import { getSettings } from "@/lib/content/queries";

export const dynamic = "force-dynamic";

/** "/" → default locale configured in the CMS (Arabic unless changed). */
export async function GET() {
  const settings = await getSettings();
  const locale = settings.defaultLocale === "en" ? "en" : "ar";
  // Relative Location: behind the reverse proxy the request URL carries the
  // container's internal address (0.0.0.0:3000), not the public domain.
  return new Response(null, {
    status: 307,
    headers: { Location: `/${locale}`, "Cache-Control": "no-store" },
  });
}
