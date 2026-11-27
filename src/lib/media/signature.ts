/**
 * Detects the real image type from the file's magic bytes. File names and the
 * client-supplied MIME type are never trusted.
 */
export type DetectedImage = "jpeg" | "png" | "webp" | "avif";

export function detectImageType(buf: Uint8Array): DetectedImage | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) {
    return "png";
  }
  // WebP: "RIFF" .... "WEBP"
  if (ascii(buf, 0, 4) === "RIFF" && ascii(buf, 8, 4) === "WEBP") return "webp";
  // AVIF: ISO-BMFF "ftyp" box with an avif/avis brand
  if (ascii(buf, 4, 4) === "ftyp") {
    const boxSize = Math.min(((buf[0]! << 24) | (buf[1]! << 16) | (buf[2]! << 8) | buf[3]!) >>> 0, 64, buf.length);
    for (let i = 8; i + 4 <= boxSize; i += 4) {
      const brand = ascii(buf, i, 4);
      if (brand === "avif" || brand === "avis") return "avif";
    }
  }
  return null;
}

function ascii(buf: Uint8Array, start: number, len: number): string {
  let s = "";
  for (let i = start; i < start + len && i < buf.length; i++) s += String.fromCharCode(buf[i]!);
  return s;
}

export const ALLOWED_UPLOAD_LABEL = "JPEG, PNG, WebP, AVIF";
