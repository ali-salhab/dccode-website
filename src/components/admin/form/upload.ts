import type { MediaAdminDTO } from "@/lib/types";

export type UploadResult = { ok: true; media: MediaAdminDTO } | { ok: false; error: string };

/** Uploads one file with progress reporting (fetch has no upload progress, so XHR is used). */
export function uploadFile(
  file: File,
  opts: { folder: string; url?: string; altAr?: string; altEn?: string; onProgress?: (pct: number) => void },
): Promise<UploadResult> {
  return new Promise((resolve) => {
    const form = new FormData();
    form.append("file", file);
    form.append("folder", opts.folder);
    if (opts.altAr) form.append("altAr", opts.altAr);
    if (opts.altEn) form.append("altEn", opts.altEn);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", opts.url ?? "/api/admin/media");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) opts.onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      const body = xhr.response as { ok?: boolean; media?: MediaAdminDTO; error?: string } | null;
      if (xhr.status >= 200 && xhr.status < 300 && body?.ok && body.media) resolve({ ok: true, media: body.media });
      else resolve({ ok: false, error: body?.error ?? (xhr.status === 413 ? "tooLarge" : "server") });
    };
    xhr.onerror = () => resolve({ ok: false, error: "network" });
    xhr.send(form);
  });
}

export const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/avif";
