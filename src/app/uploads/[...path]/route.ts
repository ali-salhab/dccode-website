import { isValidStorageKey, storage } from "@/lib/media/storage";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = { webp: "image/webp", avif: "image/avif" };

/**
 * Serves processed uploads when the app runs without Nginx (local development,
 * tests). In production Nginx serves /uploads/ directly from the volume and
 * this handler is never reached.
 */
export async function GET(_request: Request, { params }: RouteContext<"/uploads/[...path]">) {
  const { path } = await params;
  const key = path.join("/");
  if (!isValidStorageKey(key)) return new Response("Not found", { status: 404 });
  const ext = key.split(".").pop() ?? "";
  const type = TYPES[ext];
  if (!type) return new Response("Not found", { status: 404 });
  try {
    const data = await storage().read(key);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": type,
        "Content-Length": String(data.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
