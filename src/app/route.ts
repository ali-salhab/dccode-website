import { NextResponse, type NextRequest } from "next/server";
import { getSettings } from "@/lib/content/queries";

export const dynamic = "force-dynamic";

/** "/" → default locale configured in the CMS (Arabic unless changed). */
export async function GET(request: NextRequest) {
  const settings = await getSettings();
  const locale = settings.defaultLocale === "en" ? "en" : "ar";
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}`;
  return NextResponse.redirect(url, 307);
}
