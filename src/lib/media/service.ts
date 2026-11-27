import "server-only";
import { Types, type Model } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import {
  Certificate,
  Client,
  GalleryItem,
  HeroSlide,
  HomeSection,
  ManagementMessage,
  Media,
  Page,
  Project,
  Service,
  SiteSettings,
  type IMedia,
  type Lean,
  type MediaUsage,
} from "@/lib/db/models";
import type { MediaFolder } from "@/lib/constants";
import { storage } from "./storage";
import type { ProcessedImage } from "./process";

type UsageSource = {
  kind: string;
  model: Model<unknown>;
  label: (doc: Record<string, unknown>) => string;
};

const lbl = (v: unknown) => {
  const o = v as { ar?: string; en?: string } | undefined;
  return o?.ar || o?.en || "";
};

/** Every content collection that can reference media through its indexed `mediaRefs`. */
const SOURCES: UsageSource[] = [
  { kind: "service", model: Service as unknown as Model<unknown>, label: (d) => lbl(d.title) },
  { kind: "project", model: Project as unknown as Model<unknown>, label: (d) => lbl(d.title) },
  { kind: "page", model: Page as unknown as Model<unknown>, label: (d) => String(d.key ?? "") },
  { kind: "section", model: HomeSection as unknown as Model<unknown>, label: (d) => String(d.key ?? "") },
  { kind: "hero", model: HeroSlide as unknown as Model<unknown>, label: (d) => lbl(d.heading) },
  { kind: "work", model: GalleryItem as unknown as Model<unknown>, label: (d) => lbl(d.title) },
  { kind: "client", model: Client as unknown as Model<unknown>, label: (d) => lbl(d.name) },
  { kind: "certificate", model: Certificate as unknown as Model<unknown>, label: (d) => lbl(d.title) },
  { kind: "management", model: ManagementMessage as unknown as Model<unknown>, label: () => "management" },
  { kind: "settings", model: SiteSettings as unknown as Model<unknown>, label: () => "settings" },
];

/** Authoritative usage lookup (scans `mediaRefs` across all content). */
export async function findMediaUsage(mediaId: string): Promise<MediaUsage[]> {
  await connectDB();
  const id = new Types.ObjectId(mediaId);
  const results = await Promise.all(
    SOURCES.map(async (src) => {
      const docs = (await src.model
        .find({ mediaRefs: id })
        .select("title name key heading")
        .limit(50)
        .lean()) as unknown as Record<string, unknown>[];
      return docs.map((d) => ({ kind: src.kind, id: String(d._id), label: src.label(d) }));
    }),
  );
  return results.flat();
}

/** Recomputes the denormalised `usage` list on the given media documents. */
export async function refreshMediaUsage(ids: Iterable<string | Types.ObjectId | null | undefined>) {
  const unique = [...new Set([...ids].filter(Boolean).map(String))].filter((id) => Types.ObjectId.isValid(id));
  await Promise.all(
    unique.map(async (id) => {
      const usage = await findMediaUsage(id);
      await Media.updateOne({ _id: new Types.ObjectId(id) }, { $set: { usage } });
    }),
  );
}

export async function storeProcessedFiles(processed: ProcessedImage) {
  const s = storage();
  const written: string[] = [];
  try {
    for (const f of processed.files) {
      await s.put(f.key, f.data);
      written.push(f.key);
    }
  } catch (err) {
    await Promise.all(written.map((k) => s.delete(k).catch(() => undefined)));
    throw err;
  }
}

export function mediaFieldsFromProcessed(processed: ProcessedImage) {
  const s = storage();
  return {
    filename: processed.main.key.split("/").pop()!,
    storageKey: processed.main.key,
    url: s.publicUrl(processed.main.key),
    mimeType: "image/webp",
    size: processed.main.size,
    width: processed.width,
    height: processed.height,
    hasAlpha: processed.hasAlpha,
    placeholder: processed.placeholder,
    checksum: processed.checksum,
    originalFormat: processed.originalFormat,
    variants: processed.files.map((f) => ({
      format: f.format,
      width: f.width,
      height: f.height,
      key: f.key,
      url: s.publicUrl(f.key),
      size: f.size,
    })),
  };
}

export async function createMediaFromProcessed(
  processed: ProcessedImage,
  meta: { originalName: string; folder: MediaFolder; alt?: { ar: string; en: string }; uploadedBy?: string | null; originalSize: number },
) {
  await connectDB();
  await storeProcessedFiles(processed);
  try {
    return await Media.create({
      ...mediaFieldsFromProcessed(processed),
      originalName: meta.originalName.slice(0, 255),
      originalSize: meta.originalSize,
      folder: meta.folder,
      alt: meta.alt ?? { ar: "", en: "" },
      uploadedBy: meta.uploadedBy ? new Types.ObjectId(meta.uploadedBy) : null,
    });
  } catch (err) {
    await deleteFilesFor(processed.files.map((f) => f.key));
    throw err;
  }
}

export async function deleteFilesFor(keys: string[]) {
  const s = storage();
  await Promise.all(keys.map((k) => s.delete(k).catch((err) => console.error("[media] delete failed", k, err))));
}

export function fileKeysOf(doc: Pick<Lean<IMedia>, "storageKey" | "variants">): string[] {
  return [...new Set([doc.storageKey, ...(doc.variants ?? []).map((v) => v.key)])];
}
