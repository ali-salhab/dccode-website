"use server";

import { Types } from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import { Media, type IMedia, type Lean } from "@/lib/db/models";
import { logAudit } from "@/lib/audit";
import { invalidate } from "@/lib/cache";
import { TAGS } from "@/lib/cache-tags";
import { MEDIA_FOLDERS, PAGE_SIZE } from "@/lib/constants";
import { toMediaAdminDTO } from "@/lib/content/dto";
import { deleteFilesFor, fileKeysOf, findMediaUsage } from "@/lib/media/service";
import { requestMeta } from "@/lib/utils/request";
import { escapeRegex } from "@/lib/validation/common";
import { mediaUpdateInput } from "@/lib/validation/content";
import type { ActionResult, MediaAdminDTO } from "@/lib/types";
import { ActionError, ok, runAction } from "../action-utils";

const listInput = z.object({
  q: z.string().trim().max(100).default(""),
  folder: z.union([z.enum(MEDIA_FOLDERS), z.literal("")]).default(""),
  page: z.number().int().min(1).max(10_000).default(1),
  pageSize: z.number().int().min(1).max(60).default(PAGE_SIZE),
});

export type MediaListResult = { items: MediaAdminDTO[]; total: number; pages: number; page: number };

/** Paginated media listing used by the library and the image picker. */
export async function listMedia(input: unknown): Promise<ActionResult<MediaListResult>> {
  return runAction("dashboard:view", async () => {
    const { q, folder, page, pageSize } = listInput.parse(input ?? {});
    await connectDB();
    const filter: Record<string, unknown> = {};
    if (folder) filter.folder = folder;
    if (q) {
      const rx = new RegExp(escapeRegex(q), "i");
      filter.$or = [{ originalName: rx }, { "alt.ar": rx }, { "alt.en": rx }];
    }
    const [docs, total] = await Promise.all([
      Media.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean<Lean<IMedia>[]>(),
      Media.countDocuments(filter),
    ]);
    return ok({ items: docs.map(toMediaAdminDTO), total, pages: Math.max(1, Math.ceil(total / pageSize)), page });
  });
}

export async function getMediaDetails(id: string): Promise<ActionResult<MediaAdminDTO>> {
  return runAction("dashboard:view", async () => {
    if (!Types.ObjectId.isValid(id)) throw new ActionError("notFound");
    await connectDB();
    const doc = await Media.findById(id).lean<Lean<IMedia>>();
    if (!doc) throw new ActionError("notFound");
    // Refresh usage on demand so the panel is always accurate.
    const usage = await findMediaUsage(id);
    await Media.updateOne({ _id: doc._id }, { $set: { usage } });
    return ok({ ...toMediaAdminDTO(doc), usage });
  });
}

export async function updateMedia(id: string, input: unknown): Promise<ActionResult> {
  return runAction("media:edit", async (user) => {
    if (!Types.ObjectId.isValid(id)) throw new ActionError("notFound");
    const data = mediaUpdateInput.parse(input);
    await connectDB();
    const res = await Media.updateOne(
      { _id: new Types.ObjectId(id) },
      { $set: { alt: data.alt, ...(data.originalName ? { originalName: data.originalName } : {}) } },
    );
    if (res.matchedCount === 0) throw new ActionError("notFound");
    const meta = await requestMeta();
    await logAudit({ actor: user, action: "update", entityType: "media", entityId: id, summary: "alt text", ipHash: meta.ipHash });
    invalidate([TAGS.media, TAGS.all]);
    return ok();
  });
}

/** Deletes a media item and its files, refusing while any content still references it. */
export async function deleteMedia(id: string): Promise<ActionResult<{ usage?: { kind: string; label: string }[] }>> {
  return runAction("media:delete", async (user) => {
    if (!Types.ObjectId.isValid(id)) throw new ActionError("notFound");
    await connectDB();
    const doc = await Media.findById(id).lean<Lean<IMedia>>();
    if (!doc) throw new ActionError("notFound");
    const usage = await findMediaUsage(id);
    if (usage.length > 0) {
      await Media.updateOne({ _id: doc._id }, { $set: { usage } });
      throw new ActionError("mediaInUse");
    }
    await Media.deleteOne({ _id: doc._id });
    await deleteFilesFor(fileKeysOf(doc));
    const meta = await requestMeta();
    await logAudit({ actor: user, action: "delete", entityType: "media", entityId: id, summary: doc.originalName, ipHash: meta.ipHash });
    return ok({});
  });
}
