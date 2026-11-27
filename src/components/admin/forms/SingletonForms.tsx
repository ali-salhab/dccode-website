"use client";

import { useLocale, useTranslations } from "next-intl";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { LOCALES, SECTION_THEMES, type ContentStatus, type PageKey, type SectionKey } from "@/lib/constants";
import { SECTION_DEFS, DEFAULT_SETTINGS } from "@/lib/content/defaults";
import {
  aboutInput,
  contactSettingsInput,
  footerSettingsInput,
  generalSettingsInput,
  heroSettingsInput,
  homeSectionInput,
  managementInput,
  pageInput,
  seoSettingsInput,
  visionMissionInput,
} from "@/lib/validation/content";
import {
  saveContactSettings,
  saveFooterSettings,
  saveGeneralSettings,
  saveHeroSettings,
  saveManagement,
  savePage,
  saveSection,
  saveSeoSettings,
  saveVisionMission,
} from "@/server/actions/singletons";
import { testSmtp } from "@/server/actions/messages";
import type { MediaAdminDTO } from "@/lib/types";
import { useRunAction } from "../common";
import { ColorField, Field, FormSection, ItemsField, LocalizedField, NumberField, SelectField, SwitchField, TextField } from "../form/fields";
import { CtaField, LocalizedRichField, SeoFields, StatusField } from "../form/composite";
import { MediaField } from "../form/MediaPicker";
import { DEFAULTS, L, mergeDefaults } from "./defaults";
import { FormShell } from "./FormShell";

type Common = { values: unknown; previews: Record<string, MediaAdminDTO>; canPublish: boolean; initialStatus?: ContentStatus };

const PAGE_PATHS: Record<PageKey, string> = {
  home: "",
  about: "/about",
  services: "/services",
  projects: "/projects",
  "previous-works": "/previous-works",
  management: "/management",
  contact: "/contact",
  privacy: "/privacy",
  terms: "/terms",
};

/* ============================== Home section ============================== */

export function SectionForm({ sectionKey, values, previews, canPublish, initialStatus }: Common & { sectionKey: SectionKey }) {
  const t = useTranslations("admin");
  const def = SECTION_DEFS[sectionKey];
  const f = def.fields;
  const defaults = mergeDefaults({ ...DEFAULTS.section(), theme: def.defaultTheme, visible: def.defaultVisible }, values);
  return (
    <FormShell schema={homeSectionInput} defaultValues={defaults} previews={previews} submit={(v) => saveSection(sectionKey, v)} initialStatus={initialStatus}>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormSection title={t("form.sections.content")} description={t(`sections.help.${sectionKey}`)}>
            {f.eyebrow && <LocalizedField name="eyebrow" label={t("form.eyebrow")} maxLength={120} />}
            {f.heading && <LocalizedField name="heading" label={t("form.heading")} maxLength={200} hint={t("form.highlightHint")} />}
            {f.description && <LocalizedField name="description" label={t("form.description")} multiline rows={3} maxLength={1200} />}
            {f.image && <MediaField name="image" label={t("form.image")} />}
          </FormSection>
          {f.items && (
            <FormSection title={t("sections.items")}>
              <ItemsField name="items" label={t("sections.items")} />
            </FormSection>
          )}
          {(f.cta || f.secondaryCta) && (
            <FormSection title={t("hero.buttons")}>
              {f.cta && <CtaField name="cta" label={t("hero.primaryCta")} />}
              {f.secondaryCta && <CtaField name="secondaryCta" label={t("hero.secondaryCta")} />}
            </FormSection>
          )}
        </div>
        <div className="space-y-6">
          <FormSection title={t("form.sections.publishing")}>
            <SwitchField name="visible" label={t("sections.visible")} description={t("sections.visibleHint")} disabled={!canPublish} />
            <StatusField canPublish={canPublish} />
            {f.theme && (
              <SelectField name="theme" label={t("sections.theme")} options={SECTION_THEMES.map((s) => ({ value: s, label: t(`sections.themes.${s}`) }))} />
            )}
            {f.limit && <NumberField name="limit" label={t("sections.limit")} min={0} max={24} hint={t("sections.limitHint")} />}
            {def.autoHideWhenEmpty && <p className="text-xs text-muted-foreground">{t("sections.autoHide")}</p>}
          </FormSection>
        </div>
      </div>
    </FormShell>
  );
}

/* ================================== Pages ================================= */

export function PageForm({ pageKey, values, previews, canPublish, initialStatus, siteName }: Common & { pageKey: PageKey; siteName: string }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const isAbout = pageKey === "about";
  return (
    <FormShell
      schema={isAbout ? aboutInput : pageInput}
      defaultValues={mergeDefaults(isAbout ? DEFAULTS.about() : DEFAULTS.page(), values)}
      previews={previews}
      submit={(v) => savePage(pageKey, v)}
      initialStatus={initialStatus}
      previewHref={`/api/preview?type=page&id=${pageKey}&locale=${locale}`}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormSection title={t("form.sections.content")}>
            <LocalizedField name="title" label={t("form.title")} maxLength={160} required hint={t("form.highlightHint")} />
            <LocalizedField name="subtitle" label={t("form.subtitle")} multiline rows={2} maxLength={400} />
            {isAbout && (
              <>
                <LocalizedField name="intro" label={t("about.intro")} multiline rows={6} maxLength={3000} hint={t("about.introHint")} />
                <LocalizedField name="philosophy" label={t("about.philosophy")} multiline rows={3} maxLength={2000} />
              </>
            )}
            <LocalizedRichField name="body" label={isAbout ? t("about.extra") : t("form.body")} />
          </FormSection>
          {pageKey !== "home" && (
            <FormSection title={t("form.sections.seo")}>
              <SeoFields path={PAGE_PATHS[pageKey]} siteName={siteName} />
            </FormSection>
          )}
          {pageKey === "home" && (
            <FormSection title={t("form.sections.seo")}>
              <SeoFields path="" siteName={siteName} />
            </FormSection>
          )}
        </div>
        <div className="space-y-6">
          <FormSection title={t("form.sections.publishing")}>
            <StatusField canPublish={canPublish} />
          </FormSection>
          <FormSection title={t("form.sections.media")}>
            {pageKey !== "home" && <MediaField name="heroImage" label={t("form.heroImage")} hint={t("form.heroImageHint")} />}
            {isAbout && <MediaField name="image" label={t("about.image")} />}
          </FormSection>
          {isAbout && (
            <FormSection title={t("about.highlight")} description={t("about.highlightHint")}>
              <TextField name="highlight.value" label={t("form.value")} maxLength={20} dir="ltr" placeholder="10+" />
              <LocalizedField name="highlight.label" label={t("form.label")} maxLength={60} />
            </FormSection>
          )}
        </div>
      </div>
    </FormShell>
  );
}

export function VisionMissionForm({ values, previews }: { values: unknown; previews: Record<string, MediaAdminDTO> }) {
  const t = useTranslations("admin");
  return (
    <FormShell schema={visionMissionInput} defaultValues={mergeDefaults(DEFAULTS.visionMission(), values)} previews={previews} submit={(v) => saveVisionMission(v)}>
      <div className="space-y-6">
        <FormSection title={t("visionMission.title")}>
          <LocalizedField name="vision" label={t("visionMission.vision")} multiline rows={4} maxLength={1200} />
          <LocalizedField name="mission" label={t("visionMission.mission")} multiline rows={4} maxLength={1200} />
        </FormSection>
        <FormSection title={t("visionMission.values")} description={t("visionMission.valuesHint")}>
          <ItemsField name="values" label={t("visionMission.values")} />
        </FormSection>
      </div>
    </FormShell>
  );
}

export function ManagementForm({ values, previews, canPublish, initialStatus }: Common) {
  const t = useTranslations("admin");
  const locale = useLocale();
  return (
    <FormShell
      schema={managementInput}
      defaultValues={mergeDefaults(DEFAULTS.management(), values)}
      previews={previews}
      submit={(v) => saveManagement(v)}
      initialStatus={initialStatus}
      previewHref={`/api/preview?type=management&locale=${locale}`}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormSection title={t("form.sections.content")}>
            <LocalizedField name="heading" label={t("form.heading")} maxLength={200} required hint={t("form.highlightHint")} />
            <LocalizedField name="excerpt" label={t("management.excerpt")} multiline rows={4} maxLength={800} hint={t("management.excerptHint")} />
            <LocalizedRichField name="message" label={t("management.message")} />
          </FormSection>
        </div>
        <div className="space-y-6">
          <FormSection title={t("form.sections.publishing")}>
            <StatusField canPublish={canPublish} />
          </FormSection>
          <FormSection title={t("management.signatory")}>
            <LocalizedField name="name" label={t("form.name")} maxLength={160} />
            <LocalizedField name="position" label={t("management.position")} maxLength={160} />
            <MediaField name="portrait" label={t("management.portrait")} />
            <MediaField name="signature" label={t("management.signature")} hint={t("management.signatureHint")} />
          </FormSection>
        </div>
      </div>
    </FormShell>
  );
}

/* ================================= Settings =============================== */

function OpacitySlider({ name, label, hint }: { name: string; label: string; hint?: string }) {
  const { control, setValue } = useFormContext();
  const value = Number(useWatch({ control, name }) ?? 0.6);
  return (
    <Field label={label} hint={hint}>
      <div className="flex items-center gap-4">
        <Slider value={[value]} min={0} max={0.95} step={0.05} onValueChange={(v) => setValue(name, v[0] ?? 0.6, { shouldDirty: true })} className="flex-1" aria-label={label} />
        <span className="w-12 text-sm tabular-nums" dir="ltr">
          {Math.round(value * 100)}%
        </span>
      </div>
    </Field>
  );
}

function RangeField({ name, label, min, max, step, hint }: { name: string; label: string; min: number; max: number; step: number; hint?: string }) {
  const { control, setValue } = useFormContext();
  const value = Number(useWatch({ control, name }) ?? min);
  return (
    <Field label={label} hint={hint}>
      <div className="flex items-center gap-4">
        <Slider value={[value]} min={min} max={max} step={step} onValueChange={(v) => setValue(name, v[0] ?? min, { shouldDirty: true })} className="flex-1" aria-label={label} />
        <span className="w-12 text-sm tabular-nums" dir="ltr">
          {value}
        </span>
      </div>
    </Field>
  );
}

export function HeroSettingsForm({ values }: { values: unknown }) {
  const t = useTranslations("admin.hero");
  return (
    <FormShell schema={heroSettingsInput} defaultValues={mergeDefaults(DEFAULT_SETTINGS.hero, values)} previews={{}} submit={(v) => saveHeroSettings(v)} showLangTabs={false}>
      <div className="grid gap-6 lg:grid-cols-2">
        <FormSection title={t("appearance")}>
          <OpacitySlider name="overlayOpacity" label={t("overlay")} hint={t("overlayHint")} />
          <RangeField name="slideDuration" label={t("slideDuration")} min={4} max={30} step={1} hint={t("slideDurationHint")} />
          <SwitchField name="zoomEnabled" label={t("zoom")} description={t("zoomHint")} />
          <SwitchField name="parallaxEnabled" label={t("parallax")} description={t("parallaxHint")} />
        </FormSection>
        <FormSection title={t("particles")}>
          <SwitchField name="particlesEnabled" label={t("particlesEnabled")} description={t("particlesHint")} />
          <ColorField name="particleColor" label={t("particleColor")} />
          <RangeField name="particleDensity" label={t("particleDensity")} min={0} max={100} step={5} />
          <RangeField name="particleSpeed" label={t("particleSpeed")} min={0.1} max={3} step={0.1} />
        </FormSection>
      </div>
    </FormShell>
  );
}

function PhonesField() {
  const t = useTranslations("admin.settings");
  const { control } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: "phones" });
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">{t("phones")}</span>
        <Button type="button" variant="outline" size="sm" disabled={fields.length >= 5} onClick={() => append({ label: L(), number: "" })}>
          <Plus /> {t("addPhone")}
        </Button>
      </div>
      {fields.map((f, i) => (
        <div key={f.id} className="grid items-end gap-3 rounded-lg border p-3 md:grid-cols-[1fr_1fr_auto]">
          <TextField name={`phones.${i}.number`} label={t("phoneNumber")} dir="ltr" maxLength={30} placeholder="+963 …" />
          <LocalizedField name={`phones.${i}.label`} label={t("phoneLabel")} maxLength={60} />
          <Button type="button" variant="ghost" size="icon" onClick={() => remove(i)} aria-label={t("removePhone")}>
            <Trash2 className="text-destructive" />
          </Button>
        </div>
      ))}
    </div>
  );
}

export function GeneralSettingsForm({ values, previews }: { values: unknown; previews: Record<string, MediaAdminDTO> }) {
  const t = useTranslations("admin.settings");
  const base = {
    companyName: DEFAULT_SETTINGS.companyName,
    shortName: DEFAULT_SETTINGS.shortName,
    tagline: DEFAULT_SETTINGS.tagline,
    logo: null,
    logoAlt: null,
    favicon: null,
    defaultLocale: "ar",
    colors: DEFAULT_SETTINGS.colors,
    phones: [],
    email: "",
    whatsapp: "",
    address: L(),
    workingHours: L(),
    mapUrl: "",
    socials: DEFAULT_SETTINGS.socials,
    topBar: DEFAULT_SETTINGS.topBar,
    quoteCta: DEFAULT_SETTINGS.quoteCta,
    floatingWhatsapp: true,
  };
  return (
    <FormShell schema={generalSettingsInput} defaultValues={mergeDefaults(base, values)} previews={previews} submit={(v) => saveGeneralSettings(v)}>
      <div className="grid gap-6 lg:grid-cols-2">
        <FormSection title={t("identity")}>
          <LocalizedField name="companyName" label={t("companyName")} maxLength={160} required />
          <TextField name="shortName" label={t("shortName")} maxLength={40} dir="ltr" required hint={t("shortNameHint")} />
          <LocalizedField name="tagline" label={t("tagline")} maxLength={200} />
          <SelectField name="defaultLocale" label={t("defaultLocale")} options={LOCALES.map((l) => ({ value: l, label: l === "ar" ? "العربية" : "English" }))} />
        </FormSection>
        <FormSection title={t("branding")}>
          <MediaField name="logo" label={t("logo")} folder="branding" hint={t("logoHint")} />
          <MediaField name="logoAlt" label={t("logoAlt")} folder="branding" hint={t("logoAltHint")} />
          <MediaField name="favicon" label={t("favicon")} folder="branding" hint={t("faviconHint")} />
        </FormSection>
        <FormSection title={t("colors")} description={t("colorsHint")}>
          <ColorField name="colors.primary" label={t("primaryColor")} />
          <ColorField name="colors.secondary" label={t("secondaryColor")} />
          <ColorField name="colors.accent" label={t("accentColor")} />
        </FormSection>
        <FormSection title={t("contactInfo")}>
          <PhonesField />
          <TextField name="email" label={t("email")} type="email" dir="ltr" maxLength={254} />
          <TextField name="whatsapp" label={t("whatsapp")} dir="ltr" maxLength={20} hint={t("whatsappHint")} />
          <LocalizedField name="address" label={t("address")} maxLength={300} />
          <LocalizedField name="workingHours" label={t("workingHours")} maxLength={200} />
          <TextField name="mapUrl" label={t("mapUrl")} dir="ltr" maxLength={1000} placeholder="https://maps.google.com/…" />
        </FormSection>
        <FormSection title={t("socials")} description={t("socialsHint")}>
          {(["facebook", "instagram", "linkedin", "x", "youtube", "tiktok", "telegram"] as const).map((n) => (
            <TextField key={n} name={`socials.${n}`} label={n === "x" ? "X (Twitter)" : n.charAt(0).toUpperCase() + n.slice(1)} dir="ltr" maxLength={500} placeholder="https://" />
          ))}
        </FormSection>
        <FormSection title={t("header")}>
          <SwitchField name="topBar.enabled" label={t("topBar")} description={t("topBarHint")} />
          <div className="grid gap-3 sm:grid-cols-2">
            <SwitchField name="topBar.showPhone" label={t("showPhone")} />
            <SwitchField name="topBar.showEmail" label={t("showEmail")} />
            <SwitchField name="topBar.showHours" label={t("showHours")} />
            <SwitchField name="topBar.showSocials" label={t("showSocials")} />
          </div>
          <SwitchField name="quoteCta.enabled" label={t("quoteButton")} />
          <LocalizedField name="quoteCta.label" label={t("quoteLabel")} maxLength={60} />
          <TextField name="quoteCta.href" label={t("quoteHref")} dir="ltr" maxLength={500} placeholder="/contact" />
          <SwitchField name="floatingWhatsapp" label={t("floatingWhatsapp")} description={t("floatingWhatsappHint")} />
        </FormSection>
      </div>
    </FormShell>
  );
}

export function ContactSettingsForm({ values, smtpConfigured }: { values: unknown; smtpConfigured: boolean }) {
  const t = useTranslations("admin.settings");
  const { run, pending } = useRunAction();
  return (
    <FormShell
      schema={contactSettingsInput}
      defaultValues={mergeDefaults(DEFAULT_SETTINGS.contact, values)}
      previews={{}}
      submit={(v) => saveContactSettings(v)}
      headerExtra={
        <Button type="button" variant="outline" disabled={pending || !smtpConfigured} onClick={() => run(() => testSmtp(), { success: t("smtpOk"), refresh: false })}>
          {t("testSmtp")}
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <FormSection title={t("contactForm")}>
          <SwitchField name="formEnabled" label={t("formEnabled")} />
          <NumberField name="retentionDays" label={t("retentionDays")} min={0} max={3650} hint={t("retentionHint")} />
          <p className="rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">{smtpConfigured ? t("smtpConfigured") : t("smtpNotConfigured")}</p>
        </FormSection>
        <FormSection title={t("contactTexts")}>
          <LocalizedField name="successMessage" label={t("successMessage")} multiline rows={3} maxLength={500} />
          <LocalizedField name="privacyNotice" label={t("privacyNotice")} multiline rows={3} maxLength={1000} />
          <LocalizedField name="whatsappMessage" label={t("whatsappMessage")} multiline rows={2} maxLength={300} />
        </FormSection>
      </div>
    </FormShell>
  );
}

export function FooterSettingsForm({ values }: { values: unknown }) {
  const t = useTranslations("admin.footer");
  const base = { ...DEFAULT_SETTINGS.footer, copyright: DEFAULT_SETTINGS.copyright };
  return (
    <FormShell schema={footerSettingsInput} defaultValues={mergeDefaults(base, values)} previews={{}} submit={(v) => saveFooterSettings(v)}>
      <div className="grid gap-6 lg:grid-cols-2">
        <FormSection title={t("content")}>
          <LocalizedField name="about" label={t("about")} multiline rows={4} maxLength={600} />
          <LocalizedField name="copyright" label={t("copyright")} maxLength={200} hint={t("copyrightHint")} />
        </FormSection>
        <FormSection title={t("columns")}>
          <SwitchField name="showQuickLinks" label={t("showQuickLinks")} description={t("showQuickLinksHint")} />
          <SwitchField name="showServices" label={t("showServices")} />
          <NumberField name="servicesLimit" label={t("servicesLimit")} min={0} max={12} />
          <SwitchField name="showContact" label={t("showContact")} />
          <SwitchField name="showSocials" label={t("showSocials")} />
        </FormSection>
      </div>
    </FormShell>
  );
}

export function SeoSettingsForm({ values, previews, siteName }: { values: unknown; previews: Record<string, MediaAdminDTO>; siteName: string }) {
  const t = useTranslations("admin.seo");
  return (
    <FormShell
      schema={seoSettingsInput}
      defaultValues={mergeDefaults({ title: DEFAULT_SETTINGS.seo.title, description: DEFAULT_SETTINGS.seo.description, keywords: L(), image: null }, values)}
      previews={previews}
      submit={(v) => saveSeoSettings(v)}
    >
      <FormSection title={t("defaults")} description={t("defaultsHint", { site: siteName })}>
        <LocalizedField name="title" label={t("siteTitle")} maxLength={120} required />
        <LocalizedField name="description" label={t("description")} multiline rows={3} maxLength={320} />
        <LocalizedField name="keywords" label={t("keywords")} maxLength={300} hint={t("keywordsHint")} />
        <MediaField name="image" label={t("shareImage")} hint={t("shareImageHint")} />
      </FormSection>
    </FormShell>
  );
}
