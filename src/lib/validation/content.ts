import { z } from "zod";
import {
  NAV_KINDS,
  NAV_LOCATIONS,
  PROJECT_STATUSES,
  ROLES,
  SECTION_THEMES,
  MESSAGE_STATUSES,
  LOCALES,
} from "@/lib/constants";
import { localizedRich } from "@/lib/richtext/schema";
import {
  V,
  ctaSchema,
  emailSchema,
  externalUrl,
  hexColor,
  hrefSchema,
  iconSchema,
  isoDateOrNull,
  localized,
  objectId,
  optionalEmail,
  optionalHref,
  optionalObjectId,
  optionalPhone,
  orderSchema,
  passwordSchema,
  phoneSchema,
  seoSchema,
  slugSchema,
  statusSchema,
} from "./common";

const bool = (def = false) => z.boolean().default(def);

/* ----------------------------- Services ---------------------------------- */
export const serviceInput = z.object({
  title: localized(160, { requireAr: true }),
  slug: slugSchema,
  excerpt: localized(500),
  body: localizedRich,
  cover: optionalObjectId,
  gallery: z.array(objectId).max(40).default([]),
  icon: iconSchema,
  features: z.array(localized(200)).max(30).default([]),
  order: orderSchema,
  featured: bool(),
  status: statusSchema.default("draft"),
  seo: seoSchema,
});
export type ServiceInput = z.input<typeof serviceInput>;
export type ServiceData = z.output<typeof serviceInput>;

/* ----------------------------- Projects ---------------------------------- */
export const projectInput = z.object({
  title: localized(200, { requireAr: true }),
  slug: slugSchema,
  excerpt: localized(500),
  body: localizedRich,
  category: optionalObjectId,
  location: localized(160),
  client: z.object({ name: localized(160), public: bool() }),
  startDate: isoDateOrNull,
  completionDate: isoDateOrNull,
  projectStatus: z.enum(PROJECT_STATUSES).default("completed"),
  area: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v, ctx) => {
      if (v === null || v === undefined || v === "") return null;
      const n = typeof v === "number" ? v : Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 100_000_000) {
        ctx.addIssue({ code: "custom", message: V.invalid });
        return z.NEVER;
      }
      return n;
    }),
  cover: optionalObjectId,
  gallery: z.array(objectId).max(60).default([]),
  featured: bool(),
  order: orderSchema,
  status: statusSchema.default("draft"),
  isSample: bool(),
  seo: seoSchema,
});
export type ProjectInput = z.input<typeof projectInput>;
export type ProjectData = z.output<typeof projectInput>;

export const categoryInput = z.object({
  name: localized(120, { requireAr: true }),
  slug: slugSchema,
  description: localized(500),
  order: orderSchema,
  status: statusSchema.default("published"),
});
export type CategoryInput = z.input<typeof categoryInput>;

export const galleryItemInput = z.object({
  title: localized(200, { requireAr: true }),
  description: localized(600),
  image: objectId,
  category: optionalObjectId,
  project: optionalObjectId,
  location: localized(160),
  year: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v, ctx) => {
      if (v === null || v === undefined || v === "") return null;
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1950 || n > 2100) {
        ctx.addIssue({ code: "custom", message: V.invalid });
        return z.NEVER;
      }
      return n;
    }),
  order: orderSchema,
  status: statusSchema.default("draft"),
  isSample: bool(),
});
export type GalleryItemInput = z.input<typeof galleryItemInput>;

export const statisticInput = z.object({
  label: localized(120, { requireAr: true }),
  value: z.coerce.number().min(0).max(1_000_000_000),
  prefix: z.string().trim().max(6).default(""),
  suffix: z.string().trim().max(6).default(""),
  icon: iconSchema,
  order: orderSchema,
  verified: bool(),
  status: statusSchema.default("draft"),
});
export type StatisticInput = z.input<typeof statisticInput>;

export const clientInput = z.object({
  name: localized(160, { requireAr: true }),
  logo: objectId,
  url: externalUrl,
  order: orderSchema,
  status: statusSchema.default("draft"),
});
export type ClientInput = z.input<typeof clientInput>;

export const certificateInput = z.object({
  title: localized(200, { requireAr: true }),
  issuer: localized(200),
  description: localized(800),
  image: optionalObjectId,
  issueDate: isoDateOrNull,
  expiryDate: isoDateOrNull,
  referenceNumber: z.string().trim().max(80).default(""),
  order: orderSchema,
  status: statusSchema.default("draft"),
});
export type CertificateInput = z.input<typeof certificateInput>;

export const managementInput = z.object({
  name: localized(160),
  position: localized(160),
  heading: localized(200, { requireAr: true }),
  excerpt: localized(800),
  message: localizedRich,
  portrait: optionalObjectId,
  signature: optionalObjectId,
  status: statusSchema.default("draft"),
});
export type ManagementInput = z.input<typeof managementInput>;

export const heroSlideInput = z.object({
  image: objectId,
  eyebrow: localized(120),
  heading: localized(160, { requireAr: true }),
  description: localized(600),
  primaryCta: ctaSchema,
  secondaryCta: ctaSchema,
  overlayOpacity: z
    .union([z.number(), z.null()])
    .optional()
    .transform((v) => (v === undefined ? null : v))
    .pipe(z.number().min(0).max(0.95).nullable()),
  order: orderSchema,
  status: statusSchema.default("draft"),
});
export type HeroSlideInput = z.input<typeof heroSlideInput>;

export const sectionItemInput = z.object({
  icon: iconSchema,
  title: localized(120, { requireAr: true }),
  description: localized(600),
});

export const homeSectionInput = z.object({
  visible: bool(true),
  status: statusSchema.default("published"),
  theme: z.enum(SECTION_THEMES).default("light"),
  eyebrow: localized(120),
  heading: localized(200),
  description: localized(1200),
  image: optionalObjectId,
  cta: ctaSchema,
  secondaryCta: ctaSchema,
  items: z.array(sectionItemInput).max(12).default([]),
  limit: z.coerce.number().int().min(0).max(24).default(6),
});
export type HomeSectionInput = z.input<typeof homeSectionInput>;

export const pageInput = z.object({
  status: statusSchema.default("published"),
  title: localized(160, { requireAr: true }),
  subtitle: localized(400),
  heroImage: optionalObjectId,
  body: localizedRich,
  seo: seoSchema,
});
export type PageInput = z.input<typeof pageInput>;

export const aboutInput = pageInput.extend({
  intro: localized(3000),
  philosophy: localized(2000),
  image: optionalObjectId,
  highlight: z.object({ value: z.string().trim().max(20).default(""), label: localized(60) }),
});
export type AboutInput = z.input<typeof aboutInput>;

export const visionMissionInput = z.object({
  vision: localized(1200),
  mission: localized(1200),
  values: z.array(sectionItemInput).max(12).default([]),
});
export type VisionMissionInput = z.input<typeof visionMissionInput>;

export const navItemInput = z.object({
  location: z.enum(NAV_LOCATIONS),
  kind: z.enum(NAV_KINDS).default("link"),
  label: localized(80, { requireAr: true }),
  href: hrefSchema,
  parent: optionalObjectId,
  order: orderSchema,
  visible: bool(true),
  newTab: bool(),
});
export type NavItemInput = z.input<typeof navItemInput>;

/* ----------------------------- Settings ---------------------------------- */
const whatsappSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[^\d]/g, ""))
  .pipe(z.string().max(15, V.invalidPhone).refine((v) => v === "" || v.length >= 8, V.invalidPhone));

export const generalSettingsInput = z.object({
  companyName: localized(160, { requireAr: true }),
  shortName: z.string().trim().min(1, V.required).max(40, V.tooLong),
  tagline: localized(200),
  logo: optionalObjectId,
  logoAlt: optionalObjectId,
  favicon: optionalObjectId,
  defaultLocale: z.enum(LOCALES),
  colors: z.object({ primary: hexColor, secondary: hexColor, accent: hexColor }),
  phones: z.array(z.object({ label: localized(60), number: phoneSchema })).max(5).default([]),
  email: optionalEmail,
  whatsapp: whatsappSchema,
  address: localized(300),
  workingHours: localized(200),
  mapUrl: externalUrl,
  socials: z.object({
    facebook: externalUrl,
    instagram: externalUrl,
    linkedin: externalUrl,
    x: externalUrl,
    youtube: externalUrl,
    tiktok: externalUrl,
    telegram: externalUrl,
  }),
  topBar: z.object({
    enabled: bool(true),
    showPhone: bool(true),
    showEmail: bool(true),
    showHours: bool(true),
    showSocials: bool(true),
  }),
  quoteCta: z.object({ enabled: bool(true), label: localized(60), href: optionalHref }),
  floatingWhatsapp: bool(true),
});
export type GeneralSettingsInput = z.input<typeof generalSettingsInput>;

export const heroSettingsInput = z.object({
  overlayOpacity: z.coerce.number().min(0).max(0.95),
  particlesEnabled: bool(true),
  particleColor: hexColor,
  particleDensity: z.coerce.number().min(0).max(100),
  particleSpeed: z.coerce.number().min(0.1).max(3),
  parallaxEnabled: bool(true),
  zoomEnabled: bool(true),
  slideDuration: z.coerce.number().min(4).max(30),
});
export type HeroSettingsInput = z.input<typeof heroSettingsInput>;

export const contactSettingsInput = z.object({
  formEnabled: bool(true),
  retentionDays: z.coerce.number().int().min(0).max(3650),
  whatsappMessage: localized(300),
  privacyNotice: localized(1000),
  successMessage: localized(500),
});
export type ContactSettingsInput = z.input<typeof contactSettingsInput>;

export const footerSettingsInput = z.object({
  about: localized(600),
  copyright: localized(200),
  showQuickLinks: bool(true),
  showServices: bool(true),
  showContact: bool(true),
  showSocials: bool(true),
  servicesLimit: z.coerce.number().int().min(0).max(12),
});
export type FooterSettingsInput = z.input<typeof footerSettingsInput>;

export const seoSettingsInput = z.object({
  title: localized(120, { requireAr: true }),
  description: localized(320),
  keywords: localized(300),
  image: optionalObjectId,
});
export type SeoSettingsInput = z.input<typeof seoSettingsInput>;

/* ----------------------------- Users & auth ------------------------------- */
export const loginInput = z.object({
  email: z.string().trim().toLowerCase().min(1, V.required).max(254),
  password: z.string().min(1, V.required).max(200),
  next: z.string().max(300).optional().default(""),
});

export const userCreateInput = z.object({
  name: z.string().trim().min(2, V.tooShort).max(120, V.tooLong),
  email: emailSchema,
  role: z.enum(ROLES),
  active: bool(true),
  password: passwordSchema,
});
export type UserCreateInput = z.input<typeof userCreateInput>;

export const userUpdateInput = z.object({
  name: z.string().trim().min(2, V.tooShort).max(120, V.tooLong),
  email: emailSchema,
  role: z.enum(ROLES),
  active: bool(true),
  password: z.union([z.literal(""), passwordSchema]).optional().default(""),
});
export type UserUpdateInput = z.input<typeof userUpdateInput>;

export const passwordChangeInput = z
  .object({
    currentPassword: z.string().min(1, V.required).max(200),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, V.required),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: V.passwordMismatch, path: ["confirmPassword"] });
export type PasswordChangeInput = z.input<typeof passwordChangeInput>;

export const profileInput = z.object({
  name: z.string().trim().min(2, V.tooShort).max(120, V.tooLong),
  locale: z.enum(LOCALES),
});

/* ----------------------------- Media & messages --------------------------- */
export const mediaUpdateInput = z.object({
  alt: localized(300),
  originalName: z.string().trim().max(255).optional(),
});

export const messageUpdateInput = z.object({
  status: z.enum(MESSAGE_STATUSES),
  notes: z.string().trim().max(5000).optional(),
});

/* ----------------------------- Public contact form ------------------------ */
export const contactFormInput = z
  .object({
    name: z.string().trim().min(2, V.tooShort).max(120, V.tooLong),
    phone: optionalPhone,
    email: optionalEmail,
    company: z.string().trim().max(160, V.tooLong).default(""),
    service: optionalObjectId,
    subject: z.string().trim().max(200, V.tooLong).default(""),
    message: z.string().trim().min(10, V.tooShort).max(5000, V.tooLong),
    consent: z.literal(true, { error: V.consentRequired }),
    locale: z.enum(LOCALES).default("ar"),
  })
  .refine((d) => d.phone !== "" || d.email !== "", { message: "contactMethodRequired", path: ["phone"] });
export type ContactFormData = z.output<typeof contactFormInput>;
