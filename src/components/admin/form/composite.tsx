"use client";

import { useId, useState, type ReactNode } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useTranslations } from "next-intl";
import { ExternalLink, Eye, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { ContentStatus } from "@/lib/constants";
import type { RichDoc } from "@/lib/richtext/schema";
import { cn } from "@/lib/utils";
import { useFieldError, useFormLang, useMediaPreviews } from "./context";
import { Field, LocalizedField, SelectField, SwitchField } from "./fields";
import { MediaField } from "./MediaPicker";
import { RichTextEditor } from "./RichTextEditor";

export function LocalizedRichField({ name, label, hint }: { name: string; label: string; hint?: ReactNode }) {
  const { lang } = useFormLang();
  const { control } = useFormContext();
  const { previews, remember } = useMediaPreviews();
  const path = `${name}.${lang}`;
  const error = useFieldError(path);
  return (
    <Controller
      key={path}
      control={control}
      name={path}
      render={({ field }) => (
        <Field
          label={
            <>
              {label}
              <span className="ms-2 rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">{lang}</span>
            </>
          }
          error={error}
          hint={hint}
        >
          <RichTextEditor
            key={lang}
            value={(field.value as RichDoc | null) ?? null}
            onChange={(doc) => field.onChange(doc)}
            dir={lang === "ar" ? "rtl" : "ltr"}
            lang={lang}
            previews={previews}
            onRememberMedia={remember}
            invalid={Boolean(error)}
            label={label}
          />
        </Field>
      )}
    />
  );
}

export function CtaField({ name, label }: { name: string; label: string }) {
  const t = useTranslations("admin.form");
  const id = useId();
  const { register } = useFormContext();
  const error = useFieldError(`${name}.href`);
  return (
    <div className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
      <LocalizedField name={`${name}.label`} label={`${label} — ${t("buttonLabel")}`} maxLength={80} />
      <Field label={t("link")} htmlFor={id} error={error} hint={t("linkHint")}>
        <Input id={id} dir="ltr" placeholder="/contact" maxLength={500} aria-invalid={error ? true : undefined} {...register(`${name}.href`)} />
      </Field>
    </div>
  );
}

/** SEO title/description with counters and a search-result preview. */
export function SeoFields({ name = "seo", path, fallbackTitle, fallbackDescription, siteName }: { name?: string; path: string; fallbackTitle?: string; fallbackDescription?: string; siteName: string }) {
  const t = useTranslations("admin.seo");
  const { lang } = useFormLang();
  const { control } = useFormContext();
  const title = (useWatch({ control, name: `${name}.title.${lang}` }) as string) || fallbackTitle || "";
  const description = (useWatch({ control, name: `${name}.description.${lang}` }) as string) || fallbackDescription || "";
  const fullTitle = title ? `${title} | ${siteName}` : siteName;
  return (
    <div className="space-y-5">
      <LocalizedField name={`${name}.title`} label={t("title")} maxLength={70} hint={t("titleHint")} />
      <LocalizedField name={`${name}.description`} label={t("description")} multiline rows={3} maxLength={170} hint={t("descriptionHint")} />
      <MediaField name={`${name}.image`} label={t("image")} hint={t("imageHint")} />
      <SwitchField name={`${name}.noIndex`} label={t("noIndex")} description={t("noIndexHint")} />
      <div className="rounded-lg border bg-background p-4" dir={lang === "ar" ? "rtl" : "ltr"} aria-label={t("preview")}>
        <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-muted-foreground">
          <Eye className="size-3.5" /> {t("preview")}
        </p>
        <p className="truncate text-xs text-muted-foreground" dir="ltr">
          {`dccodee.com › ${lang}${path}`}
        </p>
        <p className={cn("mt-1 truncate text-lg text-[#1a0dab] dark:text-sky-300", fullTitle.length > 65 && "text-amber-700")}>{fullTitle}</p>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{description || t("noDescription")}</p>
      </div>
    </div>
  );
}

export function StatusField({ canPublish, name = "status" }: { canPublish: boolean; name?: string }) {
  const t = useTranslations("admin.status");
  const tf = useTranslations("admin.form");
  return (
    <SelectField
      name={name}
      label={tf("status")}
      hint={canPublish ? undefined : tf("editorStatusHint")}
      options={(["draft", "published", "archived"] as const)
        .filter((s) => canPublish || s === "draft")
        .map((s) => ({ value: s, label: t(s) }))}
    />
  );
}

/**
 * Sticky action bar: save (with publish confirmation when going live),
 * optional preview link, dirty indicator.
 */
export function FormActions({
  submitting,
  initialStatus,
  previewHref,
  extra,
  onSubmit,
}: {
  submitting: boolean;
  initialStatus?: ContentStatus;
  previewHref?: string;
  extra?: ReactNode;
  onSubmit: () => void;
}) {
  const t = useTranslations("admin.form");
  const { control, formState } = useFormContext();
  const status = useWatch({ control, name: "status" }) as ContentStatus | undefined;
  const [confirm, setConfirm] = useState(false);
  const goingLive = status === "published" && initialStatus !== "published";

  return (
    <>
      <div className="sticky bottom-0 z-10 -mx-4 mt-8 flex flex-wrap items-center gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
        <Button
          type="button"
          disabled={submitting}
          onClick={() => (goingLive ? setConfirm(true) : onSubmit())}
          className="min-w-32"
        >
          {submitting ? <Loader2 className="animate-spin" /> : <Save />}
          {goingLive ? t("saveAndPublish") : t("save")}
        </Button>
        {previewHref && (
          <Button type="button" variant="outline" asChild>
            <a href={previewHref} target="_blank" rel="noopener noreferrer">
              <ExternalLink /> {t("preview")}
            </a>
          </Button>
        )}
        {extra}
        <span className={cn("ms-auto text-sm", formState.isDirty ? "text-amber-600" : "text-muted-foreground")}>
          {formState.isDirty ? t("unsaved") : t("allSaved")}
        </span>
      </div>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("publishConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("publishConfirmText")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirm(false);
                onSubmit();
              }}
            >
              {t("publishNow")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
