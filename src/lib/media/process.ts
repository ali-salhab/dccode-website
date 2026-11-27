import "server-only";
import { createHash, randomUUID } from "node:crypto";
import sharp, { type Metadata, type SharpOptions } from "sharp";
import { env } from "@/lib/env";
import type { MediaFolder } from "@/lib/constants";
import { detectImageType, type DetectedImage } from "./signature";

sharp.cache(false);
sharp.concurrency(Math.max(1, Math.min(2, Number(process.env.SHARP_CONCURRENCY ?? 2))));

/** Largest stored width per folder. */
export const FOLDER_MAX_WIDTH: Record<MediaFolder, number> = {
  hero: 2560,
  projects: 1920,
  services: 1920,
  general: 1920,
  certificates: 1600,
  clients: 800,
  branding: 1024,
};

export const THUMB_WIDTH = 480;
const VARIANT_WIDTHS = [THUMB_WIDTH, 960, 1440, 1920, 2560];

export type ImageErrorCode = "tooLarge" | "unsupported" | "dimensions" | "corrupt" | "empty";

export class ImageValidationError extends Error {
  constructor(public readonly code: ImageErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ImageValidationError";
  }
}

export type ProcessedFile = {
  key: string;
  data: Buffer;
  format: "webp" | "avif";
  width: number;
  height: number;
  size: number;
};

export type ProcessedImage = {
  files: ProcessedFile[];
  main: ProcessedFile;
  width: number;
  height: number;
  hasAlpha: boolean;
  placeholder: string;
  originalFormat: DetectedImage;
  checksum: string;
};

const SHARP_FORMAT: Record<DetectedImage, string[]> = {
  jpeg: ["jpeg"],
  png: ["png"],
  webp: ["webp"],
  avif: ["heif", "avif"],
};

export type ProcessOptions = {
  maxBytes?: number;
  maxPixels?: number;
  maxDimension?: number;
  webpQuality?: number;
  avif?: boolean;
  avifQuality?: number;
  now?: Date;
};

function defaults(): Required<Omit<ProcessOptions, "now">> {
  const e = env();
  return {
    maxBytes: e.UPLOAD_MAX_BYTES,
    maxPixels: e.IMAGE_MAX_INPUT_PIXELS,
    maxDimension: e.IMAGE_MAX_DIMENSION,
    webpQuality: e.IMAGE_WEBP_QUALITY,
    avif: e.IMAGE_AVIF_ENABLED,
    avifQuality: e.IMAGE_AVIF_QUALITY,
  };
}

/**
 * Validates and converts an uploaded image into optimised, metadata-free
 * WebP (and optionally AVIF) variants. The original upload is not kept, which
 * also discards EXIF data such as GPS coordinates.
 */
export async function processImage(input: Buffer, folder: MediaFolder, options: ProcessOptions = {}): Promise<ProcessedImage> {
  const opts = { ...defaults(), ...options };
  if (!input || input.length === 0) throw new ImageValidationError("empty");
  if (input.length > opts.maxBytes) throw new ImageValidationError("tooLarge");

  const detected = detectImageType(input);
  if (!detected) throw new ImageValidationError("unsupported");

  const sharpOptions: SharpOptions = {
    limitInputPixels: opts.maxPixels,
    failOn: "error",
    sequentialRead: true,
    animated: false,
  };

  let meta: Metadata;
  try {
    meta = await sharp(input, sharpOptions).metadata();
  } catch (err) {
    // Sharp refuses images above limitInputPixels (decompression-bomb protection).
    throw new ImageValidationError(/pixel limit/i.test(String(err)) ? "dimensions" : "corrupt");
  }
  if (!meta.format || !SHARP_FORMAT[detected].includes(meta.format)) throw new ImageValidationError("unsupported");
  if (!meta.width || !meta.height) throw new ImageValidationError("corrupt");
  if (meta.width > opts.maxDimension || meta.height > opts.maxDimension) throw new ImageValidationError("dimensions");
  if (meta.width * meta.height > opts.maxPixels) throw new ImageValidationError("dimensions");

  const rotated = (meta.orientation ?? 1) >= 5;
  const srcW = rotated ? meta.height : meta.width;
  const srcH = rotated ? meta.width : meta.height;
  const maxW = Math.min(FOLDER_MAX_WIDTH[folder], srcW);
  const widths = [...new Set([...VARIANT_WIDTHS.filter((w) => w < maxW), maxW])].sort((a, b) => a - b);

  const now = options.now ?? new Date();
  const base = `${folder}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}`;
  const files: ProcessedFile[] = [];

  try {
    for (const width of widths) {
      const pipeline = () =>
        sharp(input, sharpOptions).rotate().resize({ width, withoutEnlargement: true, fit: "inside" });
      const webp = await pipeline()
        .webp({ quality: opts.webpQuality, effort: 4, smartSubsample: true })
        .toBuffer({ resolveWithObject: true });
      files.push({
        key: `${base}-${width}.webp`,
        data: webp.data,
        format: "webp",
        width: webp.info.width,
        height: webp.info.height,
        size: webp.info.size,
      });
      if (opts.avif) {
        const avif = await pipeline()
          .avif({ quality: opts.avifQuality, effort: 3 })
          .toBuffer({ resolveWithObject: true });
        files.push({
          key: `${base}-${width}.avif`,
          data: avif.data,
          format: "avif",
          width: avif.info.width,
          height: avif.info.height,
          size: avif.info.size,
        });
      }
    }
  } catch (err) {
    if (err instanceof ImageValidationError) throw err;
    throw new ImageValidationError("corrupt");
  }

  const placeholderBuf = await sharp(input, sharpOptions)
    .rotate()
    .resize({ width: 24, fit: "inside" })
    .webp({ quality: 40 })
    .toBuffer();

  const webps = files.filter((f) => f.format === "webp");
  const main = webps[webps.length - 1]!;

  return {
    files,
    main,
    width: main.width,
    height: main.height ?? Math.round((srcH / srcW) * main.width),
    hasAlpha: Boolean(meta.hasAlpha),
    placeholder: `data:image/webp;base64,${placeholderBuf.toString("base64")}`,
    originalFormat: detected,
    checksum: createHash("sha256").update(input).digest("hex"),
  };
}
