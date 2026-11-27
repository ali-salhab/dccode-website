import { AuthError, authorize } from "@/lib/auth/guard";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { logAudit } from "@/lib/audit";
import { MEDIA_FOLDERS, type MediaFolder } from "@/lib/constants";
import { toMediaAdminDTO } from "@/lib/content/dto";
import { env } from "@/lib/env";
import { ImageValidationError, processImage } from "@/lib/media/process";
import { createMediaFromProcessed } from "@/lib/media/service";
import { isSameOrigin, requestMeta } from "@/lib/utils/request";
import type { IMedia, Lean } from "@/lib/db/models";

export const dynamic = "force-dynamic";

function json(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Single-file image upload (the client uploads files one by one to report progress). */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json(403, { ok: false, error: "forbidden" });
  let user;
  try {
    user = await authorize("media:upload");
  } catch (err) {
    if (err instanceof AuthError) return json(err.code === "UNAUTHENTICATED" ? 401 : 403, { ok: false, error: err.code.toLowerCase() });
    throw err;
  }

  const maxBytes = env().UPLOAD_MAX_BYTES;
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes + 64 * 1024) return json(413, { ok: false, error: "tooLarge" });

  const limit = await consumeRateLimit(`upload:${user.id}`, 120, 10 * 60);
  if (!limit.allowed) return json(429, { ok: false, error: "rateLimited" });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(400, { ok: false, error: "invalid" });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return json(400, { ok: false, error: "missingFile" });
  if (file.size > maxBytes) return json(413, { ok: false, error: "tooLarge" });

  const folderRaw = String(form.get("folder") ?? "general");
  const folder: MediaFolder = (MEDIA_FOLDERS as readonly string[]).includes(folderRaw) ? (folderRaw as MediaFolder) : "general";
  const alt = {
    ar: String(form.get("altAr") ?? "").trim().slice(0, 300),
    en: String(form.get("altEn") ?? "").trim().slice(0, 300),
  };

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const processed = await processImage(buffer, folder);
    const doc = await createMediaFromProcessed(processed, {
      originalName: file.name.replace(/[^\p{L}\p{N}\s._()-]/gu, "").slice(0, 200) || "image",
      folder,
      alt,
      uploadedBy: user.id,
      originalSize: file.size,
    });
    const meta = await requestMeta();
    await logAudit({
      actor: user,
      action: "upload",
      entityType: "media",
      entityId: String(doc._id),
      summary: doc.originalName,
      ipHash: meta.ipHash,
    });
    return json(201, { ok: true, media: toMediaAdminDTO(doc.toObject() as unknown as Lean<IMedia>) });
  } catch (err) {
    if (err instanceof ImageValidationError) return json(422, { ok: false, error: err.code });
    console.error("[media] upload failed", err);
    return json(500, { ok: false, error: "server" });
  }
}
