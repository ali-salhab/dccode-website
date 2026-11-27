import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Project, Service } from "@/lib/db/models";
import { AuthError, authorize } from "@/lib/auth/guard";
import { PAGE_KEYS, type PageKey } from "@/lib/constants";

export const dynamic = "force-dynamic";

const PAGE_PATHS: Record<PageKey, string> = {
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

/**
 * Enables Next.js draft mode for authenticated CMS users and redirects to the
 * public page, which then renders draft content (never indexed).
 */
export async function GET(request: Request) {
  try {
    await authorize("content:edit");
  } catch (err) {
    if (err instanceof AuthError) return new Response("Unauthorized", { status: 401 });
    throw err;
  }
  const url = new URL(request.url);
  const type = url.searchParams.get("type") ?? "home";
  const id = url.searchParams.get("id") ?? "";
  const locale = url.searchParams.get("locale") === "en" ? "en" : "ar";

  let path = "";
  await connectDB();
  if (type === "service" && Types.ObjectId.isValid(id)) {
    const doc = await Service.findById(id).select("slug").lean();
    if (!doc) return new Response("Not found", { status: 404 });
    path = `/services/${doc.slug}`;
  } else if (type === "project" && Types.ObjectId.isValid(id)) {
    const doc = await Project.findById(id).select("slug").lean();
    if (!doc) return new Response("Not found", { status: 404 });
    path = `/projects/${doc.slug}`;
  } else if (type === "page" && (PAGE_KEYS as readonly string[]).includes(id)) {
    path = PAGE_PATHS[id as PageKey];
  } else if (type === "management") {
    path = "/management";
  }

  (await draftMode()).enable();
  redirect(`/${locale}${path}`);
}
