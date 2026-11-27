"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Copy, ExternalLink, ImageUp, Loader2, Replace, Trash2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MEDIA_FOLDERS, type MediaFolder } from "@/lib/constants";
import type { MediaAdminDTO } from "@/lib/types";
import { deleteMedia, getMediaDetails, updateMedia } from "@/server/actions/media";
import { cn } from "@/lib/utils";
import { ConfirmDialog, EmptyState, useFormatDate, useRunAction } from "./common";
import { ListPagination, ListToolbar } from "./data-table";
import { ACCEPTED_IMAGE_TYPES, uploadFile } from "./form/upload";

type UploadItem = { name: string; progress: number; error?: string };

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** Media library: drag & drop multi-upload with progress, details, alt text, replace, safe delete. */
export function MediaLibrary({
  items,
  page,
  pages,
  total,
  canUpload,
  canEdit,
  canDelete,
}: {
  items: MediaAdminDTO[];
  page: number;
  pages: number;
  total: number;
  canUpload: boolean;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const t = useTranslations("admin.media");
  const tc = useTranslations("admin.common");
  const locale = useLocale();
  const router = useRouter();
  const fmt = useFormatDate();
  const { run, pending } = useRunAction();
  const [folder, setFolder] = useState<MediaFolder>("general");
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [selected, setSelected] = useState<MediaAdminDTO | null>(null);
  const [alt, setAlt] = useState({ ar: "", en: "" });
  const fileRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (!list.length) return;
      setUploads(list.map((f) => ({ name: f.name, progress: 0 })));
      let okCount = 0;
      for (let i = 0; i < list.length; i++) {
        const res = await uploadFile(list[i]!, {
          folder,
          onProgress: (p) => setUploads((u) => u.map((x, j) => (j === i ? { ...x, progress: p } : x))),
        });
        if (res.ok) okCount++;
        else setUploads((u) => u.map((x, j) => (j === i ? { ...x, error: t(`uploadErrors.${res.error}`) } : x)));
      }
      if (okCount) toast.success(t("uploaded", { count: okCount }));
      setTimeout(() => setUploads((u) => u.filter((x) => x.error)), 1500);
      router.refresh();
    },
    [folder, router, t],
  );

  const openDetails = async (m: MediaAdminDTO) => {
    setSelected(m);
    setAlt(m.alt);
    const res = await getMediaDetails(m.id);
    if (res.ok) setSelected(res.data);
  };

  const replace = async (file: File) => {
    if (!selected) return;
    const res = await uploadFile(file, { folder: selected.folder, url: `/api/admin/media/${selected.id}/replace` });
    if (res.ok) {
      toast.success(t("replaced"));
      setSelected(res.media);
      router.refresh();
    } else toast.error(t(`uploadErrors.${res.error}`));
  };

  return (
    <div className="space-y-5">
      {canUpload && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 text-center transition-colors",
            dragOver ? "border-primary bg-primary/5" : "border-border",
          )}
        >
          <UploadCloud className="size-10 text-muted-foreground" strokeWidth={1.4} />
          <p className="font-semibold">{t("dropzone")}</p>
          <p className="text-sm text-muted-foreground">{t("dropzoneHint")}</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Select value={folder} onValueChange={(v) => setFolder(v as MediaFolder)}>
              <SelectTrigger className="w-44" aria-label={t("folder")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MEDIA_FOLDERS.map((f) => (
                  <SelectItem key={f} value={f}>
                    {t(`folders.${f}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <input ref={fileRef} type="file" multiple accept={ACCEPTED_IMAGE_TYPES} className="hidden" onChange={(e) => e.target.files && handleFiles(e.target.files)} />
            <Button type="button" onClick={() => fileRef.current?.click()}>
              <ImageUp /> {t("chooseFiles")}
            </Button>
          </div>
          {uploads.length > 0 && (
            <ul className="mt-2 w-full max-w-md space-y-2 text-start">
              {uploads.map((u, i) => (
                <li key={i} className="text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="truncate">{u.name}</span>
                    <span className={cn("tabular-nums", u.error && "text-destructive")}>{u.error ?? `${u.progress}%`}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded bg-muted">
                    <div className={cn("h-full transition-all", u.error ? "bg-destructive" : "bg-primary")} style={{ width: `${u.error ? 100 : u.progress}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ListToolbar filters={[{ key: "folder", label: t("folder"), options: MEDIA_FOLDERS.map((f) => ({ value: f, label: t(`folders.${f}`) })) }]} />

      {items.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {items.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => openDetails(m)} className="group block w-full overflow-hidden rounded-lg border bg-card text-start transition hover:shadow-md">
                <span className="block aspect-square overflow-hidden bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.thumbUrl} alt={m.alt.ar || m.alt.en || ""} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                </span>
                <span className="block p-2">
                  <span className="block truncate text-xs font-medium">{m.originalName}</span>
                  <span className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span dir="ltr">
                      {m.width}×{m.height}
                    </span>
                    {m.usage.length > 0 && <Badge variant="outline" className="h-4 px-1 text-[10px]">{t("inUse")}</Badge>}
                    {!m.alt.ar && !m.alt.en && <Badge variant="outline" className="h-4 border-amber-500/50 px-1 text-[10px] text-amber-600">{t("noAlt")}</Badge>}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <ListPagination page={page} pages={pages} total={total} />

      <Sheet open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side={locale === "ar" ? "left" : "right"} className="w-full overflow-y-auto sm:max-w-md">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="truncate">{selected.originalName}</SheetTitle>
                <SheetDescription dir="ltr" className="text-start">
                  {selected.width}×{selected.height} · {formatBytes(selected.size)} · {t(`folders.${selected.folder}`)} · {fmt(selected.createdAt)}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-5 px-4 pb-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selected.url} alt="" className="w-full rounded-lg border bg-muted object-contain" />
                <div className="space-y-2">
                  <Label htmlFor="alt-ar">{t("altAr")}</Label>
                  <Input id="alt-ar" dir="rtl" value={alt.ar} maxLength={300} onChange={(e) => setAlt({ ...alt, ar: e.target.value })} disabled={!canEdit} />
                  <Label htmlFor="alt-en">{t("altEn")}</Label>
                  <Input id="alt-en" dir="ltr" value={alt.en} maxLength={300} onChange={(e) => setAlt({ ...alt, en: e.target.value })} disabled={!canEdit} />
                  <p className="text-xs text-muted-foreground">{t("altHint")}</p>
                  {canEdit && (
                    <Button size="sm" disabled={pending} onClick={() => run(() => updateMedia(selected.id, { alt }), { success: t("altSaved") })}>
                      {pending && <Loader2 className="animate-spin" />}
                      {tc("save")}
                    </Button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await navigator.clipboard.writeText(new URL(selected.url, window.location.origin).toString());
                      toast.success(t("copied"));
                    }}
                  >
                    <Copy /> {t("copyUrl")}
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <a href={selected.url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink /> {t("open")}
                    </a>
                  </Button>
                  {canEdit && (
                    <>
                      <input ref={replaceRef} type="file" accept={ACCEPTED_IMAGE_TYPES} className="hidden" onChange={(e) => e.target.files?.[0] && replace(e.target.files[0])} />
                      <Button variant="outline" size="sm" onClick={() => replaceRef.current?.click()}>
                        <Replace /> {t("replace")}
                      </Button>
                    </>
                  )}
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">{t("usage")}</p>
                  {selected.usage.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t("notUsed")}</p>
                  ) : (
                    <ul className="space-y-1 text-sm">
                      {selected.usage.map((u) => (
                        <li key={`${u.kind}-${u.id}`} className="flex items-center gap-2">
                          <Badge variant="outline">{t(`usageKinds.${u.kind}`)}</Badge>
                          <span className="truncate">{u.label}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {canDelete && (
                  <ConfirmDialog
                    destructive
                    title={t("deleteTitle")}
                    description={selected.usage.length ? t("deleteBlocked") : t("deleteText")}
                    confirmLabel={tc("delete")}
                    onConfirm={async () => {
                      const res = await run(() => deleteMedia(selected.id), { success: t("deleted") });
                      if (res.ok) setSelected(null);
                    }}
                    trigger={
                      <Button variant="destructive" size="sm" disabled={selected.usage.length > 0}>
                        <Trash2 /> {tc("delete")}
                      </Button>
                    }
                  />
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
