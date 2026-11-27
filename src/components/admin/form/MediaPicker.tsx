"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check, ImagePlus, Loader2, Search, Upload, X } from "lucide-react";
import { Controller, useFormContext } from "react-hook-form";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listMedia } from "@/server/actions/media";
import type { MediaFolder } from "@/lib/constants";
import type { MediaAdminDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useErrorText } from "../common";
import { useFieldError, useMediaPreviews } from "./context";
import { ACCEPTED_IMAGE_TYPES, uploadFile } from "./upload";
import { Field } from "./fields";

/** Modal image library: search, paginate, upload and pick one or several images. */
export function MediaPickerDialog({
  open,
  onOpenChange,
  onSelect,
  folder = "general",
  multiple = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (media: MediaAdminDTO) => void;
  folder?: MediaFolder;
  multiple?: boolean;
}) {
  const t = useTranslations("admin.media");
  const errorText = useErrorText();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<MediaAdminDTO[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<MediaAdminDTO[]>([]);
  const [uploading, setUploading] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(
    async (p: number, query: string, append: boolean) => {
      setLoading(true);
      const res = await listMedia({ q: query, page: p, pageSize: 24 });
      setLoading(false);
      if (res.ok) {
        setItems((prev) => (append ? [...prev, ...res.data.items] : res.data.items));
        setPages(res.data.pages);
        setPage(p);
      } else toast.error(errorText(res.error));
    },
    [errorText],
  );

  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) setSelected([]);
  }

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => load(1, q, false), q ? 300 : 0);
    return () => clearTimeout(id);
  }, [open, q, load]);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    for (const file of Array.from(files)) {
      setUploading(0);
      const res = await uploadFile(file, { folder, onProgress: setUploading });
      if (res.ok) {
        setItems((prev) => [res.media, ...prev]);
        setSelected((prev) => (multiple ? [...prev, res.media] : [res.media]));
      } else toast.error(`${file.name}: ${t(`uploadErrors.${res.error}`)}`);
    }
    setUploading(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const toggle = (m: MediaAdminDTO) =>
    setSelected((prev) => (prev.some((x) => x.id === m.id) ? prev.filter((x) => x.id !== m.id) : multiple ? [...prev, m] : [m]));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t("pickerTitle")}</DialogTitle>
          <DialogDescription>{t("pickerDescription")}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="ps-9" aria-label={t("search")} />
          </div>
          <input ref={fileRef} type="file" accept={ACCEPTED_IMAGE_TYPES} multiple={multiple} className="hidden" onChange={(e) => onFiles(e.target.files)} />
          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading !== null}>
            {uploading !== null ? <Loader2 className="animate-spin" /> : <Upload />}
            {uploading !== null ? `${uploading}%` : t("upload")}
          </Button>
        </div>
        <div className="-mx-1 min-h-64 flex-1 overflow-y-auto px-1">
          {items.length === 0 && !loading ? (
            <p className="py-16 text-center text-sm text-muted-foreground">{t("empty")}</p>
          ) : (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {items.map((m) => {
                const isSel = selected.some((s) => s.id === m.id);
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => toggle(m)}
                      onDoubleClick={() => {
                        onSelect(m);
                        onOpenChange(false);
                      }}
                      className={cn(
                        "relative block aspect-square w-full overflow-hidden rounded-md border-2 bg-muted transition",
                        isSel ? "border-primary ring-2 ring-primary/30" : "border-transparent hover:border-muted-foreground/30",
                      )}
                      aria-pressed={isSel}
                      aria-label={m.alt.ar || m.alt.en || m.originalName}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.thumbUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                      {isSel && (
                        <span className="absolute end-1 top-1 rounded-full bg-primary p-0.5 text-primary-foreground">
                          <Check className="size-3.5" />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {loading && <Loader2 className="mx-auto my-6 animate-spin text-muted-foreground" />}
          {!loading && page < pages && (
            <div className="py-4 text-center">
              <Button type="button" variant="ghost" onClick={() => load(page + 1, q, true)}>
                {t("loadMore")}
              </Button>
            </div>
          )}
        </div>
        <DialogFooter className="items-center gap-2 sm:justify-between">
          <span className="text-sm text-muted-foreground">{t("selectedCount", { count: selected.length })}</span>
          <Button
            type="button"
            disabled={selected.length === 0}
            onClick={() => {
              selected.forEach(onSelect);
              onOpenChange(false);
            }}
          >
            {t("choose")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Preview({ media, onRemove, label }: { media: MediaAdminDTO | undefined; onRemove: () => void; label: string }) {
  return (
    <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-md border bg-muted">
      {media ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={media.thumbUrl} alt={media.alt.ar || media.alt.en || ""} className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full items-center justify-center text-xs text-muted-foreground">{label}</span>
      )}
      <Button type="button" size="icon-xs" variant="destructive" className="absolute end-1.5 top-1.5" onClick={onRemove} aria-label={label}>
        <X />
      </Button>
    </div>
  );
}

/** Single image field storing a Media id. */
export function MediaField({ name, label, folder = "general", hint, required }: { name: string; label: string; folder?: MediaFolder; hint?: string; required?: boolean }) {
  const t = useTranslations("admin.media");
  const { control } = useFormContext();
  const { previews, remember } = useMediaPreviews();
  const [open, setOpen] = useState(false);
  const error = useFieldError(name);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field label={label} error={error} hint={hint} required={required}>
          <div className="flex items-start gap-4">
            {field.value ? (
              <div className="w-48">
                <Preview media={previews[field.value]} onRemove={() => field.onChange(null)} label={t("remove")} />
              </div>
            ) : null}
            <Button type="button" variant="outline" onClick={() => setOpen(true)} className={cn(!field.value && "h-28 w-48 flex-col border-dashed", error && "border-destructive")}>
              <ImagePlus />
              {field.value ? t("change") : t("select")}
            </Button>
          </div>
          <MediaPickerDialog
            open={open}
            onOpenChange={setOpen}
            folder={folder}
            onSelect={(m) => {
              remember(m);
              field.onChange(m.id);
            }}
          />
        </Field>
      )}
    />
  );
}

/** Ordered multi-image field (galleries). */
export function GalleryField({ name, label, folder = "general", max = 40 }: { name: string; label: string; folder?: MediaFolder; max?: number }) {
  const t = useTranslations("admin.media");
  const { control, getValues, setValue } = useFormContext();
  const { previews, remember } = useMediaPreviews();
  const [open, setOpen] = useState(false);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => {
        const ids: string[] = Array.isArray(field.value) ? field.value : [];
        const move = (from: number, to: number) => {
          const next = [...ids];
          const [x] = next.splice(from, 1);
          next.splice(to, 0, x!);
          field.onChange(next);
        };
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="font-semibold">{label}</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)} disabled={ids.length >= max}>
                <ImagePlus /> {t("addImages")}
              </Button>
            </div>
            {ids.length === 0 ? (
              <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{t("noImages")}</p>
            ) : (
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {ids.map((id, i) => (
                  <li key={id} className="space-y-1">
                    <Preview media={previews[id]} onRemove={() => field.onChange(ids.filter((x) => x !== id))} label={t("remove")} />
                    <div className="flex justify-center gap-1">
                      <Button type="button" size="icon-xs" variant="ghost" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={t("moveEarlier")}>
                        <span aria-hidden="true">‹</span>
                      </Button>
                      <Button type="button" size="icon-xs" variant="ghost" disabled={i === ids.length - 1} onClick={() => move(i, i + 1)} aria-label={t("moveLater")}>
                        <span aria-hidden="true">›</span>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <MediaPickerDialog
              open={open}
              onOpenChange={setOpen}
              folder={folder}
              multiple
              onSelect={(m) => {
                remember(m);
                const current = (getValues(name) as string[] | undefined) ?? [];
                if (!current.includes(m.id)) setValue(name, [...current, m.id], { shouldDirty: true });
              }}
            />
          </div>
        );
      }}
    />
  );
}
