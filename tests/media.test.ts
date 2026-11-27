import { describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { detectImageType } from "@/lib/media/signature";
import { ImageValidationError, processImage } from "@/lib/media/process";
import { LocalStorageAdapter, isValidStorageKey } from "@/lib/media/storage";

async function jpegWithExif(width = 2400, height = 1600) {
  return sharp({ create: { width, height, channels: 3, background: "#c9a66b" } })
    .withExif({ IFD0: { Copyright: "secret-camera-owner", Make: "TestCam" } })
    .jpeg({ quality: 80 })
    .toBuffer();
}

describe("file signatures", () => {
  it("detects real image types from magic bytes", async () => {
    const png = await sharp({ create: { width: 4, height: 4, channels: 4, background: "#fff0" } }).png().toBuffer();
    const webp = await sharp({ create: { width: 4, height: 4, channels: 3, background: "#000" } }).webp().toBuffer();
    expect(detectImageType(await jpegWithExif(10, 10))).toBe("jpeg");
    expect(detectImageType(png)).toBe("png");
    expect(detectImageType(webp)).toBe("webp");
  });

  it("rejects disguised and dangerous files", () => {
    expect(detectImageType(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"))).toBeNull();
    expect(detectImageType(Buffer.from("MZ\x90\x00 executable payload....."))).toBeNull();
    expect(detectImageType(Buffer.from("<?php echo 1; ?>           "))).toBeNull();
  });
});

describe("image processing", () => {
  it("creates WebP variants, caps width per folder and strips metadata", async () => {
    const input = await jpegWithExif(3000, 2000);
    const result = await processImage(input, "projects", { avif: false });
    expect(result.main.format).toBe("webp");
    expect(result.width).toBe(1920);
    expect(result.files.map((f) => f.width)).toEqual([480, 960, 1440, 1920]);
    for (const f of result.files) {
      expect(isValidStorageKey(f.key)).toBe(true);
      const meta = await sharp(f.data).metadata();
      expect(meta.format).toBe("webp");
      expect(meta.exif).toBeUndefined();
    }
    expect(result.placeholder.startsWith("data:image/webp;base64,")).toBe(true);
  });

  it("does not upscale small images", async () => {
    const small = await sharp({ create: { width: 300, height: 200, channels: 3, background: "#123456" } }).png().toBuffer();
    const result = await processImage(small, "general", { avif: false });
    expect(result.files).toHaveLength(1);
    expect(result.width).toBe(300);
  });

  it("rejects non-images, oversized files and decompression bombs", async () => {
    await expect(processImage(Buffer.from("not an image at all, just text"), "general")).rejects.toMatchObject({ code: "unsupported" });
    const big = await jpegWithExif(200, 200);
    await expect(processImage(big, "general", { maxBytes: 100 })).rejects.toBeInstanceOf(ImageValidationError);
    const huge = await sharp({ create: { width: 8000, height: 8000, channels: 3, background: "#000" } }).png({ compressionLevel: 9 }).toBuffer();
    await expect(processImage(huge, "general", { maxPixels: 10_000_000 })).rejects.toMatchObject({ code: "dimensions" });
  });
});

describe("local storage adapter", () => {
  const adapter = new LocalStorageAdapter(path.join(os.tmpdir(), "dccode-storage-test"), "/uploads");

  it("writes, reads and deletes files under the root", async () => {
    const key = "general/2026/11/abc-123-480.webp";
    await adapter.put(key, Buffer.from("x"));
    expect(await adapter.exists(key)).toBe(true);
    expect((await adapter.read(key)).toString()).toBe("x");
    expect(adapter.publicUrl(key)).toBe(`/uploads/${key}`);
    await adapter.delete(key);
    expect(await adapter.exists(key)).toBe(false);
  });

  it("blocks path traversal and unexpected file types", () => {
    for (const bad of ["../etc/passwd", "general/../../secret.webp", "/abs/path.webp", "general/x.php", "general\\x.webp", "general/x.svg", "General/x.webp"]) {
      expect(isValidStorageKey(bad)).toBe(false);
      expect(() => adapter.resolve(bad)).toThrow();
    }
  });
});
