import { ImageResponse } from "next/og";
import { Types } from "mongoose";
import sharp from "sharp";
import { connectDB } from "@/lib/db/connect";
import { Media, type IMedia, type Lean } from "@/lib/db/models";
import { getSettings } from "@/lib/content/queries";
import { storage } from "@/lib/media/storage";

export const dynamic = "force-dynamic";

const W = 1200;
const H = 630;

/** Brand frame drawn over photos: gradient, gold rule and corner brackets (no text, so no font dependency). */
function overlaySvg(accent: string, primary: string) {
  return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${primary}" stop-opacity="0.05"/>
    <stop offset="1" stop-color="${primary}" stop-opacity="0.75"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <rect x="0" y="${H - 10}" width="${W}" height="10" fill="${accent}"/>
  <path d="M40 110V40h70M${W - 40} ${H - 120}v70h-70" fill="none" stroke="${accent}" stroke-width="6"/>
</svg>`);
}

/**
 * Social sharing images.
 * - `?media=<id>`: 1200×630 JPEG crop of an uploaded image with the brand frame.
 * - otherwise: a generated brand card using the company name from settings.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const mediaId = url.searchParams.get("media");
  const settings = await getSettings();
  const { accent, primary } = settings.colors;

  if (mediaId && Types.ObjectId.isValid(mediaId)) {
    try {
      await connectDB();
      const media = await Media.findById(mediaId).select("variants storageKey").lean<Lean<IMedia>>();
      if (media) {
        const best =
          media.variants.filter((v) => v.format === "webp" && v.width >= W).sort((a, b) => a.width - b.width)[0] ??
          media.variants.filter((v) => v.format === "webp").sort((a, b) => b.width - a.width)[0];
        const input = await storage().read(best?.key ?? media.storageKey);
        const jpeg = await sharp(input)
          .resize(W, H, { fit: "cover", position: "attention" })
          .composite([{ input: overlaySvg(accent, primary) }])
          .jpeg({ quality: 82, mozjpeg: true })
          .toBuffer();
        return new Response(new Uint8Array(jpeg), {
          headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
        });
      }
    } catch (err) {
      console.error("[og] media image failed", err);
    }
  }

  const name = settings.companyName.en || settings.shortName;
  const tagline = settings.tagline.en;
  // Rendered to a buffer (not streamed) so failures surface here instead of as an empty body.
  const image = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: `linear-gradient(135deg, ${primary} 0%, ${settings.colors.secondary} 100%)`,
          color: "white",
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", left: 40, top: 40, width: 80, height: 80, borderLeft: `6px solid ${accent}`, borderTop: `6px solid ${accent}` }} />
        <div style={{ position: "absolute", right: 40, bottom: 40, width: 80, height: 80, borderRight: `6px solid ${accent}`, borderBottom: `6px solid ${accent}` }} />
        <div style={{ fontSize: 34, letterSpacing: 8, color: accent, fontWeight: 700 }}>{settings.shortName}</div>
        <div style={{ fontSize: 72, fontWeight: 800, marginTop: 20, lineHeight: 1.1 }}>{name}</div>
        {tagline ? <div style={{ fontSize: 30, marginTop: 28, opacity: 0.75 }}>{tagline}</div> : null}
        <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: 10, background: accent }} />
      </div>
    ),
    { width: W, height: H },
  );
  try {
    const png = await image.arrayBuffer();
    return new Response(png, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" } });
  } catch (err) {
    console.error("[og] brand card failed", err);
    return new Response("Image unavailable", { status: 500 });
  }
}
