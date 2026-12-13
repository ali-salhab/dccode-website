import "server-only";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Media, type IMedia, type Lean, collectMediaIds } from "@/lib/db/models";
import type { LocalizedRich, LocalizedText, MediaAdminDTO, MediaDTO, RichContentDTO, SeoDTO } from "@/lib/types";
import type { RichDoc } from "@/lib/richtext/schema";
import { mediaUrl } from "@/lib/media/url";

type Id = Types.ObjectId | string | null | undefined;

export function idStr(id: Id): string | null {
  return id ? String(id) : null;
}

export function lt(v: { ar?: string; en?: string } | null | undefined): LocalizedText {
  return { ar: v?.ar ?? "", en: v?.en ?? "" };
}

export function iso(d: Date | string | null | undefined): string | null {
  if (!d) return null;
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toMediaDTO(m: Lean<IMedia>): MediaDTO {
  return {
    id: String(m._id),
    url: mediaUrl(m.url),
    width: m.width,
    height: m.height,
    alt: lt(m.alt),
    placeholder: m.placeholder ?? "",
    variants: (m.variants ?? [])
      .map((v) => ({ format: v.format, width: v.width, url: mediaUrl(v.url) }))
      .sort((a, b) => a.width - b.width),
  };
}

export function toMediaAdminDTO(m: Lean<IMedia>): MediaAdminDTO {
  const thumb = mediaUrl(
    (m.variants ?? []).filter((v) => v.format === "webp").sort((a, b) => a.width - b.width)[0]?.url ?? m.url,
  );
  return {
    ...toMediaDTO(m),
    originalName: m.originalName,
    folder: m.folder,
    size: m.size,
    mimeType: m.mimeType,
    usage: (m.usage ?? []).map((u) => ({ kind: u.kind, id: u.id, label: u.label })),
    createdAt: iso(m.createdAt) ?? "",
    thumbUrl: thumb,
  };
}

export type MediaMap = Map<string, MediaDTO>;

/** Loads every referenced media document in a single query. */
export async function loadMediaMap(ids: Iterable<Id>): Promise<MediaMap> {
  const unique = [...new Set([...ids].filter(Boolean).map(String))].filter((id) => Types.ObjectId.isValid(id));
  const map: MediaMap = new Map();
  if (unique.length === 0) return map;
  await connectDB();
  const docs = await Media.find({ _id: { $in: unique } })
    .select("url width height alt placeholder variants")
    .lean<Lean<IMedia>[]>();
  for (const d of docs) map.set(String(d._id), toMediaDTO(d));
  return map;
}

/** Media map for a set of content documents, using their stored `mediaRefs` (or a deep scan as fallback). */
export async function mediaMapFor(docs: unknown[]): Promise<MediaMap> {
  const ids: string[] = [];
  for (const d of docs) {
    const refs = (d as { mediaRefs?: unknown[] })?.mediaRefs;
    if (Array.isArray(refs) && refs.length) ids.push(...refs.map(String));
    else ids.push(...collectMediaIds(d));
  }
  return loadMediaMap(ids);
}

export function pickMedia(map: MediaMap, id: Id): MediaDTO | null {
  const key = idStr(id);
  return key ? (map.get(key) ?? null) : null;
}

export function pickMediaList(map: MediaMap, ids: Id[] | null | undefined): MediaDTO[] {
  return (ids ?? []).map((id) => pickMedia(map, id)).filter((m): m is MediaDTO => m !== null);
}

export function richDTO(body: { ar?: unknown; en?: unknown } | null | undefined, map: MediaMap): RichContentDTO {
  const doc: LocalizedRich = {
    ar: (body?.ar as RichDoc | null) ?? null,
    en: (body?.en as RichDoc | null) ?? null,
  };
  const media: Record<string, MediaDTO> = {};
  for (const id of collectMediaIds(doc)) {
    const m = map.get(id);
    if (m) media[id] = m;
  }
  return { doc, media };
}

export function seoDTO(
  seo: { title?: LocalizedText; description?: LocalizedText; image?: Id; noIndex?: boolean } | null | undefined,
  map: MediaMap,
): SeoDTO {
  return {
    title: lt(seo?.title),
    description: lt(seo?.description),
    image: pickMedia(map, seo?.image),
    noIndex: Boolean(seo?.noIndex),
  };
}
