import { Types } from "mongoose";
import { AuthError, authorize } from "@/lib/auth/guard";
import { logAudit } from "@/lib/audit";
import { invalidate } from "@/lib/cache";
import { TAGS } from "@/lib/cache-tags";
import { toMediaAdminDTO } from "@/lib/content/dto";
import { connectDB } from "@/lib/db/connect";
import { Media, type IMedia, type Lean } from "@/lib/db/models";
import { env } from "@/lib/env";
import { ImageValidationError, processImage } from "@/lib/media/process";
import { deleteFilesFor, fileKeysOf, mediaFieldsFromProcessed, storeProcessedFiles } from "@/lib/media/service";
import { isSameOrigin, requestMeta } from "@/lib/utils/request";

export const dynamic = "force-dynamic";

function json(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Replaces the image behind an existing media item. References keep working
 * (same id) while new immutable filenames bust every cache.
 */
export async function POST(request: Request, { params }: RouteContext<"/api/admin/media/[id]/replace">) {
  if (!isSameOrigin(request)) return json(403, { ok: false, error: "forbidden" });
  let user;
  try {
    user = await authorize("media:edit");
  } catch (err) {
    if (err instanceof AuthError) return json(err.code === "UNAUTHENTICATED" ? 401 : 403, { ok: false, error: err.code.toLowerCase() });
    throw err;
  }
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return json(404, { ok: false, error: "notFound" });

  const maxBytes = env().UPLOAD_MAX_BYTES;
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes + 64 * 1024) return json(413, { ok: false, error: "tooLarge" });

  await connectDB();
  const existing = await Media.findById(id).lean<Lean<IMedia>>();
  if (!existing) return json(404, { ok: false, error: "notFound" });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(400, { ok: false, error: "invalid" });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return json(400, { ok: false, error: "missingFile" });
  if (file.size > maxBytes) return json(413, { ok: false, error: "tooLarge" });

  try {
    const processed = await processImage(Buffer.from(await file.arrayBuffer()), existing.folder);
    await storeProcessedFiles(processed);
    const updated = await Media.findByIdAndUpdate(
      id,
      { $set: { ...mediaFieldsFromProcessed(processed), originalSize: file.size } },
      { returnDocument: "after" },
    ).lean<Lean<IMedia>>();
    await deleteFilesFor(fileKeysOf(existing));
    invalidate([TAGS.all, TAGS.media]);
    const meta = await requestMeta();
    await logAudit({ actor: user, action: "replace", entityType: "media", entityId: id, summary: existing.originalName, ipHash: meta.ipHash });
    return json(200, { ok: true, media: updated ? toMediaAdminDTO(updated) : null });
  } catch (err) {
    if (err instanceof ImageValidationError) return json(422, { ok: false, error: err.code });
    console.error("[media] replace failed", err);
    return json(500, { ok: false, error: "server" });
  }
}
