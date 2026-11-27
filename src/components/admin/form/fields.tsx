"use client";

import { useId, type ReactNode } from "react";
import { Controller, useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ICON_NAMES, type Locale } from "@/lib/constants";
import { slugFromTitles } from "@/lib/utils/slug";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/site/Icon";
import { getPath, hasLangErrors, useFieldError, useFormLang } from "./context";

/* --------------------------------- Shell ---------------------------------- */

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
  aside,
}: {
  label?: ReactNode;
  htmlFor?: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  children: ReactNode;
  className?: string;
  aside?: ReactNode;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {(label || aside) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <Label htmlFor={htmlFor} className="text-sm font-semibold">
              {label}
              {required && <span className="text-destructive">*</span>}
            </Label>
          )}
          {aside}
        </div>
      )}
      {children}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

export function FormSection({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card p-5 shadow-xs md:p-6", className)}>
      <header className="mb-5">
        <h2 className="font-heading text-base font-bold">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </header>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

/* --------------------------- Language tab switch -------------------------- */

export function LangTabs() {
  const { lang, setLang } = useFormLang();
  const t = useTranslations("admin.form");
  const {
    formState: { errors },
  } = useFormContext();
  return (
    <Tabs value={lang} onValueChange={(v) => setLang(v as Locale)}>
      <TabsList aria-label={t("contentLanguage")}>
        {(["ar", "en"] as const).map((l) => (
          <TabsTrigger key={l} value={l} className="gap-2 px-4">
            {l === "ar" ? "العربية" : "English"}
            {hasLangErrors(errors, l) && <span className="size-2 rounded-full bg-destructive" aria-label={t("hasErrors")} />}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

/* ------------------------------ Basic inputs ------------------------------ */

export function TextField({
  name,
  label,
  hint,
  required,
  type = "text",
  maxLength,
  dir,
  placeholder,
}: {
  name: string;
  label: string;
  hint?: ReactNode;
  required?: boolean;
  type?: string;
  maxLength?: number;
  dir?: "ltr" | "rtl";
  placeholder?: string;
}) {
  const id = useId();
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <Field label={label} htmlFor={id} error={error} hint={hint} required={required}>
      <Input
        id={id}
        type={type}
        dir={dir}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        {...register(name, type === "number" ? { valueAsNumber: true } : undefined)}
      />
    </Field>
  );
}

export function NumberField({ name, label, hint, min, max, step }: { name: string; label: string; hint?: ReactNode; min?: number; max?: number; step?: number }) {
  const id = useId();
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <Field label={label} htmlFor={id} error={error} hint={hint}>
      <Input id={id} type="number" inputMode="decimal" dir="ltr" min={min} max={max} step={step} aria-invalid={error ? true : undefined} {...register(name, { setValueAs: (v) => (v === "" || v === null ? null : Number(v)) })} />
    </Field>
  );
}

export function DateField({ name, label, hint }: { name: string; label: string; hint?: ReactNode }) {
  const id = useId();
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <Field label={label} htmlFor={id} error={error} hint={hint}>
      <Input id={id} type="date" dir="ltr" aria-invalid={error ? true : undefined} {...register(name, { setValueAs: (v) => (v ? v : null) })} />
    </Field>
  );
}

export function SwitchField({ name, label, description, disabled }: { name: string; label: string; description?: string; disabled?: boolean }) {
  const id = useId();
  const { control } = useFormContext();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
          <div className="space-y-1">
            <Label htmlFor={id} className="font-semibold">
              {label}
            </Label>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          <Switch id={id} checked={Boolean(field.value)} onCheckedChange={field.onChange} disabled={disabled} />
        </div>
      )}
    />
  );
}

export function SelectField({
  name,
  label,
  options,
  placeholder,
  hint,
  allowEmpty,
  required,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  placeholder?: string;
  hint?: ReactNode;
  allowEmpty?: boolean;
  required?: boolean;
}) {
  const { control } = useFormContext();
  const error = useFieldError(name);
  const t = useTranslations("admin.common");
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field label={label} error={error} hint={hint} required={required}>
          <Select value={field.value ? String(field.value) : allowEmpty ? "__none" : undefined} onValueChange={(v) => field.onChange(v === "__none" ? null : v)}>
            <SelectTrigger className="w-full" aria-invalid={error ? true : undefined} aria-label={label}>
              <SelectValue placeholder={placeholder ?? t("choose")} />
            </SelectTrigger>
            <SelectContent>
              {allowEmpty && <SelectItem value="__none">{t("none")}</SelectItem>}
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
    />
  );
}

export function ColorField({ name, label, hint }: { name: string; label: string; hint?: ReactNode }) {
  const id = useId();
  const { register, control } = useFormContext();
  const value = useWatch({ control, name }) as string;
  const error = useFieldError(name);
  return (
    <Field label={label} htmlFor={id} error={error} hint={hint}>
      <div className="flex items-center gap-3">
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <input
              type="color"
              aria-label={label}
              value={/^#[0-9a-fA-F]{6}$/.test(field.value ?? "") ? field.value : "#000000"}
              onChange={(e) => field.onChange(e.target.value.toUpperCase())}
              className="h-10 w-14 cursor-pointer rounded-md border bg-transparent p-1"
            />
          )}
        />
        <Input id={id} dir="ltr" className="font-mono uppercase" maxLength={7} {...register(name)} />
        <span className="size-10 shrink-0 rounded-md border" style={{ background: /^#[0-9a-fA-F]{6}$/.test(value ?? "") ? value : "transparent" }} />
      </div>
    </Field>
  );
}

/* ---------------------------- Localized fields ---------------------------- */

/**
 * Edits one language of a { ar, en } value; the form-wide language tab
 * decides which one is shown. The other language is displayed for reference.
 */
export function LocalizedField({
  name,
  label,
  multiline,
  rows = 4,
  maxLength,
  required,
  hint,
  placeholder,
}: {
  name: string;
  label: string;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  required?: boolean;
  hint?: ReactNode;
  placeholder?: string;
}) {
  const id = useId();
  const { lang } = useFormLang();
  const { register, control } = useFormContext();
  const t = useTranslations("admin.form");
  const path = `${name}.${lang}`;
  const value = (useWatch({ control, name: path }) as string | undefined) ?? "";
  const other = (useWatch({ control, name: `${name}.${lang === "ar" ? "en" : "ar"}` }) as string | undefined) ?? "";
  const error = useFieldError(path);
  const dir = lang === "ar" ? "rtl" : "ltr";
  const counter = maxLength ? (
    <span className={cn("text-xs tabular-nums text-muted-foreground", value.length > maxLength && "text-destructive")} dir="ltr">
      {value.length}/{maxLength}
    </span>
  ) : null;
  const common = {
    id,
    dir,
    lang,
    placeholder,
    "aria-invalid": error ? true : undefined,
    ...register(path),
  } as const;

  return (
    <Field
      label={
        <>
          {label}
          <span className="ms-2 rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">{lang}</span>
        </>
      }
      htmlFor={id}
      error={error}
      required={required && lang === "ar"}
      aside={counter}
      hint={
        <>
          {hint}
          {!value && other && (
            <span className="mt-1 block truncate" dir={lang === "ar" ? "ltr" : "rtl"}>
              {t("otherLanguage")}: {other}
            </span>
          )}
        </>
      }
    >
      {multiline ? <Textarea rows={rows} {...common} /> : <Input {...common} />}
    </Field>
  );
}

/* ---------------------------------- Slug ---------------------------------- */

export function SlugField({ name = "slug", source = "title", prefix }: { name?: string; source?: string; prefix: string }) {
  const id = useId();
  const t = useTranslations("admin.form");
  const { register, setValue, control } = useFormContext();
  const title = useWatch({ control, name: source }) as { ar?: string; en?: string } | undefined;
  const slug = (useWatch({ control, name }) as string) ?? "";
  const error = useFieldError(name);
  return (
    <Field
      label={t("slug")}
      htmlFor={id}
      error={error}
      required
      hint={
        <span dir="ltr" className="block truncate text-start">
          {prefix}
          <strong>{slug || "…"}</strong>
        </span>
      }
    >
      <div className="flex gap-2">
        <Input id={id} dir="ltr" className="font-mono" maxLength={120} aria-invalid={error ? true : undefined} {...register(name, { setValueAs: (v: string) => v.trim().toLowerCase() })} />
        <Button type="button" variant="outline" onClick={() => setValue(name, slugFromTitles(title ?? {}), { shouldDirty: true, shouldValidate: true })}>
          <RefreshCw />
          <span className="hidden sm:inline">{t("generate")}</span>
        </Button>
      </div>
    </Field>
  );
}

/* ---------------------------------- Icon ---------------------------------- */

export function IconField({ name, label }: { name: string; label: string }) {
  const t = useTranslations("admin.common");
  const { control } = useFormContext();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field label={label}>
          <Select value={field.value || "__none"} onValueChange={(v) => field.onChange(v === "__none" ? "" : v)}>
            <SelectTrigger className="w-full" aria-label={label}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectItem value="__none">{t("none")}</SelectItem>
              {ICON_NAMES.map((n) => (
                <SelectItem key={n} value={n}>
                  <Icon name={n} className="size-4" />
                  <span dir="ltr">{n}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
    />
  );
}

/* ------------------------------ Repeatables ------------------------------- */

/** List of { icon, title, description } items (why-us features, values…). */
export function ItemsField({ name, label, max = 12 }: { name: string; label: string; max?: number }) {
  const t = useTranslations("admin.form");
  const { control } = useFormContext();
  const { fields, append, remove, move } = useFieldArray({ control, name });
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-semibold">{label}</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={fields.length >= max}
          onClick={() => append({ icon: "", title: { ar: "", en: "" }, description: { ar: "", en: "" } })}
        >
          <Plus /> {t("addItem")}
        </Button>
      </div>
      {fields.length === 0 && <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">{t("noItems")}</p>}
      {fields.map((f, i) => (
        <div key={f.id} className="space-y-4 rounded-lg border bg-muted/20 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground">#{i + 1}</span>
            <div className="flex gap-1">
              <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={t("moveUp")}>
                <ArrowUp />
              </Button>
              <Button type="button" variant="ghost" size="icon" disabled={i === fields.length - 1} onClick={() => move(i, i + 1)} aria-label={t("moveDown")}>
                <ArrowDown />
              </Button>
              <Button type="button" variant="ghost" size="icon" onClick={() => remove(i)} aria-label={t("removeItem")}>
                <Trash2 className="text-destructive" />
              </Button>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <IconField name={`${name}.${i}.icon`} label={t("icon")} />
            <div className="md:col-span-2">
              <LocalizedField name={`${name}.${i}.title`} label={t("itemTitle")} maxLength={120} required />
            </div>
          </div>
          <LocalizedField name={`${name}.${i}.description`} label={t("itemDescription")} multiline rows={2} maxLength={600} />
        </div>
      ))}
    </div>
  );
}

/** Simple list of localized one-liners (service features). */
export function LocalizedListField({ name, label, max = 30 }: { name: string; label: string; max?: number }) {
  const t = useTranslations("admin.form");
  const { lang } = useFormLang();
  const { control, register, formState } = useFormContext();
  const { fields, append, remove, move } = useFieldArray({ control, name });
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-semibold">
          {label}
          <span className="ms-2 rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">{lang}</span>
        </Label>
        <Button type="button" variant="outline" size="sm" disabled={fields.length >= max} onClick={() => append({ ar: "", en: "" })}>
          <Plus /> {t("addItem")}
        </Button>
      </div>
      {fields.map((f, i) => {
        const err = getPath(formState.errors, `${name}.${i}.${lang}`);
        return (
          <div key={f.id} className="flex items-center gap-2">
            <Input dir={lang === "ar" ? "rtl" : "ltr"} maxLength={200} aria-invalid={err ? true : undefined} {...register(`${name}.${i}.${lang}`)} aria-label={`${label} ${i + 1}`} />
            <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={t("moveUp")}>
              <ArrowUp />
            </Button>
            <Button type="button" variant="ghost" size="icon" onClick={() => remove(i)} aria-label={t("removeItem")}>
              <Trash2 className="text-destructive" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}
