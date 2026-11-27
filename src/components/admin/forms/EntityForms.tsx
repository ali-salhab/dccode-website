"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useFormContext, useWatch } from "react-hook-form";
import { TriangleAlert } from "lucide-react";
import { PROJECT_STATUSES, type ContentStatus, type Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import {
  categoryInput,
  certificateInput,
  clientInput,
  galleryItemInput,
  heroSlideInput,
  projectInput,
  serviceInput,
  statisticInput,
} from "@/lib/validation/content";
import { saveEntity } from "@/server/actions/entities";
import type { LocalizedText, MediaAdminDTO } from "@/lib/types";
import { Slider } from "@/components/ui/slider";
import { DateField, Field, FormSection, IconField, LocalizedField, LocalizedListField, NumberField, SelectField, SlugField, SwitchField, TextField } from "../form/fields";
import { CtaField, LocalizedRichField, SeoFields, StatusField } from "../form/composite";
import { GalleryField, MediaField } from "../form/MediaPicker";
import { DEFAULTS, mergeDefaults } from "./defaults";
import { FormShell } from "./FormShell";

type BaseProps = {
  id: string | null;
  values: unknown;
  previews: Record<string, MediaAdminDTO>;
  canPublish: boolean;
  initialStatus?: ContentStatus;
  siteName?: string;
};

function useAfterCreate(basePath: string, id: string | null) {
  const router = useRouter();
  return (res: { data?: { id?: string } }) => {
    if (!id && res.data?.id) router.replace(`${basePath}/${res.data.id}`);
  };
}

/* ================================ Service ================================= */

export function ServiceForm({ id, values, previews, canPublish, initialStatus, siteName = "" }: BaseProps) {
  const t = useTranslations("admin.form");
  const locale = useLocale();
  const after = useAfterCreate("/admin/services", id);
  return (
    <FormShell
      schema={serviceInput}
      defaultValues={mergeDefaults(DEFAULTS.service(), values)}
      previews={previews}
      submit={(v) => saveEntity("service", id, v)}
      onSuccess={after}
      initialStatus={initialStatus}
      previewHref={id ? `/api/preview?type=service&id=${id}&locale=${locale}` : undefined}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormSection title={t("sections.content")}>
            <LocalizedField name="title" label={t("title")} maxLength={160} required />
            <SlugField prefix="/services/" />
            <LocalizedField name="excerpt" label={t("excerpt")} multiline rows={3} maxLength={500} hint={t("excerptHint")} />
            <LocalizedRichField name="body" label={t("body")} />
          </FormSection>
          <FormSection title={t("sections.features")}>
            <LocalizedListField name="features" label={t("features")} />
          </FormSection>
          <FormSection title={t("sections.gallery")}>
            <GalleryField name="gallery" label={t("gallery")} folder="services" />
          </FormSection>
          <FormSection title={t("sections.seo")}>
            <SeoFields path="/services/…" siteName={siteName} />
          </FormSection>
        </div>
        <div className="space-y-6">
          <FormSection title={t("sections.publishing")}>
            <StatusField canPublish={canPublish} />
            <SwitchField name="featured" label={t("featured")} description={t("featuredHint")} />
            <NumberField name="order" label={t("order")} min={0} hint={t("orderHint")} />
          </FormSection>
          <FormSection title={t("sections.media")}>
            <MediaField name="cover" label={t("cover")} folder="services" />
            <IconField name="icon" label={t("icon")} />
          </FormSection>
        </div>
      </div>
    </FormShell>
  );
}

/* ================================ Project ================================= */

export function ProjectForm({
  id,
  values,
  previews,
  canPublish,
  initialStatus,
  siteName = "",
  categories,
}: BaseProps & { categories: { id: string; name: LocalizedText }[] }) {
  const t = useTranslations("admin.form");
  const tp = useTranslations("admin.projects");
  const locale = useLocale() as Locale;
  const after = useAfterCreate("/admin/projects", id);
  return (
    <FormShell
      schema={projectInput}
      defaultValues={mergeDefaults(DEFAULTS.project(), values)}
      previews={previews}
      submit={(v) => saveEntity("project", id, v)}
      onSuccess={after}
      initialStatus={initialStatus}
      previewHref={id ? `/api/preview?type=project&id=${id}&locale=${locale}` : undefined}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormSection title={t("sections.content")}>
            <LocalizedField name="title" label={t("title")} maxLength={200} required />
            <SlugField prefix="/projects/" />
            <LocalizedField name="excerpt" label={t("excerpt")} multiline rows={3} maxLength={500} />
            <LocalizedRichField name="body" label={t("body")} />
          </FormSection>
          <FormSection title={tp("details")}>
            <div className="grid gap-5 md:grid-cols-2">
              <SelectField
                name="category"
                label={tp("category")}
                allowEmpty
                options={categories.map((c) => ({ value: c.id, label: tl(c.name, locale) }))}
              />
              <SelectField
                name="projectStatus"
                label={tp("projectStatus")}
                options={PROJECT_STATUSES.map((s) => ({ value: s, label: tp(`statuses.${s}`) }))}
              />
              <LocalizedField name="location" label={tp("location")} maxLength={160} />
              <NumberField name="area" label={tp("area")} min={0} hint={tp("areaHint")} />
              <DateField name="startDate" label={tp("startDate")} />
              <DateField name="completionDate" label={tp("completionDate")} />
            </div>
            <LocalizedField name="client.name" label={tp("client")} maxLength={160} />
            <SwitchField name="client.public" label={tp("clientPublic")} description={tp("clientPublicHint")} />
          </FormSection>
          <FormSection title={t("sections.gallery")}>
            <GalleryField name="gallery" label={t("gallery")} folder="projects" max={60} />
          </FormSection>
          <FormSection title={t("sections.seo")}>
            <SeoFields path="/projects/…" siteName={siteName} />
          </FormSection>
        </div>
        <div className="space-y-6">
          <FormSection title={t("sections.publishing")}>
            <StatusField canPublish={canPublish} />
            <SwitchField name="featured" label={t("featured")} description={t("featuredHint")} />
            <SwitchField name="isSample" label={t("isSample")} description={t("isSampleHint")} />
            <NumberField name="order" label={t("order")} min={0} hint={t("orderHint")} />
          </FormSection>
          <FormSection title={t("sections.media")}>
            <MediaField name="cover" label={t("cover")} folder="projects" />
          </FormSection>
        </div>
      </div>
    </FormShell>
  );
}

/* ================================ Category ================================ */

export function CategoryForm({ id, values, previews, canPublish, initialStatus }: BaseProps) {
  const t = useTranslations("admin.form");
  const after = useAfterCreate("/admin/categories", id);
  return (
    <FormShell
      schema={categoryInput}
      defaultValues={mergeDefaults(DEFAULTS.category(), values)}
      previews={previews}
      submit={(v) => saveEntity("category", id, v)}
      onSuccess={after}
      initialStatus={initialStatus}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <FormSection title={t("sections.content")} className="lg:col-span-2">
          <LocalizedField name="name" label={t("name")} maxLength={120} required />
          <SlugField source="name" prefix="/projects?category=" />
          <LocalizedField name="description" label={t("description")} multiline rows={3} maxLength={500} />
        </FormSection>
        <FormSection title={t("sections.publishing")}>
          <StatusField canPublish={canPublish} />
          <NumberField name="order" label={t("order")} min={0} />
        </FormSection>
      </div>
    </FormShell>
  );
}

/* ============================= Previous work ============================== */

export function WorkForm({
  id,
  values,
  previews,
  canPublish,
  initialStatus,
  categories,
  projects,
}: BaseProps & { categories: { id: string; name: LocalizedText }[]; projects: { id: string; name: LocalizedText }[] }) {
  const t = useTranslations("admin.form");
  const tp = useTranslations("admin.projects");
  const locale = useLocale() as Locale;
  const after = useAfterCreate("/admin/works", id);
  return (
    <FormShell
      schema={galleryItemInput}
      defaultValues={mergeDefaults(DEFAULTS.work(), values)}
      previews={previews}
      submit={(v) => saveEntity("work", id, v)}
      onSuccess={after}
      initialStatus={initialStatus}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormSection title={t("sections.content")}>
            <MediaField name="image" label={t("image")} folder="projects" required />
            <LocalizedField name="title" label={t("title")} maxLength={200} required />
            <LocalizedField name="description" label={t("description")} multiline rows={3} maxLength={600} />
            <div className="grid gap-5 md:grid-cols-2">
              <LocalizedField name="location" label={tp("location")} maxLength={160} />
              <NumberField name="year" label={t("year")} min={1950} max={2100} />
            </div>
          </FormSection>
        </div>
        <div className="space-y-6">
          <FormSection title={t("sections.publishing")}>
            <StatusField canPublish={canPublish} />
            <SwitchField name="isSample" label={t("isSample")} description={t("isSampleHint")} />
            <NumberField name="order" label={t("order")} min={0} />
          </FormSection>
          <FormSection title={tp("details")}>
            <SelectField name="category" label={tp("category")} allowEmpty options={categories.map((c) => ({ value: c.id, label: tl(c.name, locale) }))} />
            <SelectField name="project" label={t("linkedProject")} allowEmpty options={projects.map((c) => ({ value: c.id, label: tl(c.name, locale) }))} />
          </FormSection>
        </div>
      </div>
    </FormShell>
  );
}

/* =============================== Statistic ================================ */

function VerifiedWarning() {
  const t = useTranslations("admin.form");
  const { control } = useFormContext();
  const verified = useWatch({ control, name: "verified" });
  if (verified) return null;
  return (
    <p className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {t("unverifiedHint")}
    </p>
  );
}

export function StatisticForm({ id, values, previews, canPublish, initialStatus }: BaseProps) {
  const t = useTranslations("admin.form");
  const after = useAfterCreate("/admin/statistics", id);
  return (
    <FormShell
      schema={statisticInput}
      defaultValues={mergeDefaults(DEFAULTS.statistic(), values)}
      previews={previews}
      submit={(v) => saveEntity("statistic", id, v)}
      onSuccess={after}
      initialStatus={initialStatus}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <FormSection title={t("sections.content")} className="lg:col-span-2">
          <LocalizedField name="label" label={t("label")} maxLength={120} required />
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField name="prefix" label={t("prefix")} maxLength={6} dir="ltr" />
            <NumberField name="value" label={t("value")} min={0} />
            <TextField name="suffix" label={t("suffix")} maxLength={6} dir="ltr" />
          </div>
          <IconField name="icon" label={t("icon")} />
        </FormSection>
        <FormSection title={t("sections.publishing")}>
          <SwitchField name="verified" label={t("verified")} description={t("verifiedHint")} />
          <VerifiedWarning />
          <StatusField canPublish={canPublish} />
          <NumberField name="order" label={t("order")} min={0} />
        </FormSection>
      </div>
    </FormShell>
  );
}

/* ================================= Client ================================= */

export function ClientForm({ id, values, previews, canPublish, initialStatus }: BaseProps) {
  const t = useTranslations("admin.form");
  const after = useAfterCreate("/admin/clients", id);
  return (
    <FormShell
      schema={clientInput}
      defaultValues={mergeDefaults(DEFAULTS.client(), values)}
      previews={previews}
      submit={(v) => saveEntity("client", id, v)}
      onSuccess={after}
      initialStatus={initialStatus}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <FormSection title={t("sections.content")} className="lg:col-span-2">
          <LocalizedField name="name" label={t("name")} maxLength={160} required />
          <MediaField name="logo" label={t("logo")} folder="clients" required hint={t("logoHint")} />
          <TextField name="url" label={t("website")} dir="ltr" placeholder="https://" maxLength={500} />
        </FormSection>
        <FormSection title={t("sections.publishing")}>
          <StatusField canPublish={canPublish} />
          <NumberField name="order" label={t("order")} min={0} />
        </FormSection>
      </div>
    </FormShell>
  );
}

/* ============================== Certificate =============================== */

export function CertificateForm({ id, values, previews, canPublish, initialStatus }: BaseProps) {
  const t = useTranslations("admin.form");
  const after = useAfterCreate("/admin/certificates", id);
  return (
    <FormShell
      schema={certificateInput}
      defaultValues={mergeDefaults(DEFAULTS.certificate(), values)}
      previews={previews}
      submit={(v) => saveEntity("certificate", id, v)}
      onSuccess={after}
      initialStatus={initialStatus}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <FormSection title={t("sections.content")} className="lg:col-span-2">
          <LocalizedField name="title" label={t("title")} maxLength={200} required />
          <LocalizedField name="issuer" label={t("issuer")} maxLength={200} />
          <LocalizedField name="description" label={t("description")} multiline rows={3} maxLength={800} />
          <MediaField name="image" label={t("image")} folder="certificates" />
          <div className="grid gap-5 sm:grid-cols-3">
            <DateField name="issueDate" label={t("issueDate")} />
            <DateField name="expiryDate" label={t("expiryDate")} />
            <TextField name="referenceNumber" label={t("referenceNumber")} dir="ltr" maxLength={80} />
          </div>
        </FormSection>
        <FormSection title={t("sections.publishing")}>
          <StatusField canPublish={canPublish} />
          <NumberField name="order" label={t("order")} min={0} />
        </FormSection>
      </div>
    </FormShell>
  );
}

/* =============================== Hero slide =============================== */

function OverlayField() {
  const t = useTranslations("admin.hero");
  const { control, setValue } = useFormContext();
  const value = useWatch({ control, name: "overlayOpacity" }) as number | null;
  return (
    <Field label={t("overlayOverride")} hint={t("overlayOverrideHint")}>
      <div className="flex items-center gap-4">
        <SwitchToggle checked={value !== null} onChange={(on) => setValue("overlayOpacity", on ? 0.6 : null, { shouldDirty: true })} label={t("override")} />
        {value !== null && (
          <>
            <Slider value={[value]} min={0} max={0.95} step={0.05} onValueChange={(v) => setValue("overlayOpacity", v[0] ?? 0.6, { shouldDirty: true })} className="flex-1" aria-label={t("overlayOverride")} />
            <span className="w-12 text-sm tabular-nums" dir="ltr">
              {Math.round(value * 100)}%
            </span>
          </>
        )}
      </div>
    </Field>
  );
}

function SwitchToggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function HeroSlideForm({ id, values, previews, canPublish, initialStatus }: BaseProps) {
  const t = useTranslations("admin.form");
  const th = useTranslations("admin.hero");
  const after = useAfterCreate("/admin/hero", id);
  return (
    <FormShell
      schema={heroSlideInput}
      defaultValues={mergeDefaults(DEFAULTS.heroSlide(), values)}
      previews={previews}
      submit={(v) => saveEntity("heroSlide", id, v)}
      onSuccess={after}
      initialStatus={initialStatus}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormSection title={t("sections.content")}>
            <MediaField name="image" label={th("background")} folder="hero" required hint={th("backgroundHint")} />
            <LocalizedField name="eyebrow" label={th("eyebrow")} maxLength={120} />
            <LocalizedField name="heading" label={th("heading")} maxLength={160} required hint={t("highlightHint")} />
            <LocalizedField name="description" label={t("description")} multiline rows={3} maxLength={600} />
          </FormSection>
          <FormSection title={th("buttons")}>
            <CtaField name="primaryCta" label={th("primaryCta")} />
            <CtaField name="secondaryCta" label={th("secondaryCta")} />
          </FormSection>
        </div>
        <div className="space-y-6">
          <FormSection title={t("sections.publishing")}>
            <StatusField canPublish={canPublish} />
            <NumberField name="order" label={t("order")} min={0} />
            <OverlayField />
          </FormSection>
        </div>
      </div>
    </FormShell>
  );
}
