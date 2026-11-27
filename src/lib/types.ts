/**
 * Serializable data-transfer types shared by server components, client
 * components and the admin UI. No Mongoose types here.
 */
import type {
  ContentStatus,
  Locale,
  MediaFolder,
  MessageStatus,
  NavKind,
  NavLocation,
  ProjectStatus,
  Role,
  SectionKey,
  SectionTheme,
  PageKey,
} from "@/lib/constants";
import type { RichDoc } from "@/lib/richtext/schema";

export type LocalizedText = { ar: string; en: string };
export type LocalizedRich = { ar: RichDoc | null; en: RichDoc | null };

export type MediaVariantDTO = { format: "webp" | "avif"; width: number; url: string };

export type MediaDTO = {
  id: string;
  url: string;
  width: number;
  height: number;
  alt: LocalizedText;
  placeholder: string;
  variants: MediaVariantDTO[];
};

export type MediaAdminDTO = MediaDTO & {
  originalName: string;
  folder: MediaFolder;
  size: number;
  mimeType: string;
  usage: { kind: string; id: string; label: string }[];
  createdAt: string;
  thumbUrl: string;
};

export type CtaDTO = { label: LocalizedText; href: string };
export type SeoDTO = { title: LocalizedText; description: LocalizedText; image: MediaDTO | null; noIndex: boolean };

export type SiteSettingsDTO = {
  companyName: LocalizedText;
  shortName: string;
  tagline: LocalizedText;
  logo: MediaDTO | null;
  logoAlt: MediaDTO | null;
  favicon: MediaDTO | null;
  colors: { primary: string; secondary: string; accent: string };
  phones: { label: LocalizedText; number: string }[];
  email: string;
  whatsapp: string;
  address: LocalizedText;
  workingHours: LocalizedText;
  mapUrl: string;
  socials: Record<"facebook" | "instagram" | "linkedin" | "x" | "youtube" | "tiktok" | "telegram", string>;
  defaultLocale: Locale;
  seo: { title: LocalizedText; description: LocalizedText; keywords: LocalizedText; image: MediaDTO | null };
  copyright: LocalizedText;
  topBar: { enabled: boolean; showPhone: boolean; showEmail: boolean; showHours: boolean; showSocials: boolean };
  hero: {
    overlayOpacity: number;
    particlesEnabled: boolean;
    particleColor: string;
    particleDensity: number;
    particleSpeed: number;
    parallaxEnabled: boolean;
    zoomEnabled: boolean;
    slideDuration: number;
  };
  contact: {
    formEnabled: boolean;
    retentionDays: number;
    whatsappMessage: LocalizedText;
    privacyNotice: LocalizedText;
    successMessage: LocalizedText;
  };
  footer: {
    about: LocalizedText;
    showQuickLinks: boolean;
    showServices: boolean;
    showContact: boolean;
    showSocials: boolean;
    servicesLimit: number;
  };
  quoteCta: { enabled: boolean; label: LocalizedText; href: string };
  floatingWhatsapp: boolean;
};

export type NavItemDTO = {
  id: string;
  kind: NavKind;
  location: NavLocation;
  label: LocalizedText;
  href: string;
  newTab: boolean;
  children: NavItemDTO[];
};

export type HeroSlideDTO = {
  id: string;
  image: MediaDTO | null;
  eyebrow: LocalizedText;
  heading: LocalizedText;
  description: LocalizedText;
  primaryCta: CtaDTO;
  secondaryCta: CtaDTO;
  overlayOpacity: number | null;
};

export type SectionItemDTO = { icon: string; title: LocalizedText; description: LocalizedText };

export type HomeSectionDTO = {
  id: string;
  key: SectionKey;
  order: number;
  visible: boolean;
  status: ContentStatus;
  theme: SectionTheme;
  eyebrow: LocalizedText;
  heading: LocalizedText;
  description: LocalizedText;
  image: MediaDTO | null;
  cta: CtaDTO;
  secondaryCta: CtaDTO;
  items: SectionItemDTO[];
  limit: number;
};

export type RichContentDTO = { doc: LocalizedRich; media: Record<string, MediaDTO> };

export type ServiceCardDTO = {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  icon: string;
  cover: MediaDTO | null;
  featured: boolean;
};

export type ServiceDTO = ServiceCardDTO & {
  body: RichContentDTO;
  gallery: MediaDTO[];
  features: LocalizedText[];
  seo: SeoDTO;
  status: ContentStatus;
  updatedAt: string;
};

export type CategoryDTO = { id: string; slug: string; name: LocalizedText; description: LocalizedText; count?: number };

export type ProjectCardDTO = {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  category: CategoryDTO | null;
  location: LocalizedText;
  projectStatus: ProjectStatus;
  cover: MediaDTO | null;
  featured: boolean;
  isSample: boolean;
  completionDate: string | null;
};

export type ProjectDTO = ProjectCardDTO & {
  body: RichContentDTO;
  client: LocalizedText | null;
  startDate: string | null;
  area: number | null;
  gallery: MediaDTO[];
  seo: SeoDTO;
  status: ContentStatus;
  updatedAt: string;
};

export type GalleryItemDTO = {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  image: MediaDTO | null;
  category: CategoryDTO | null;
  projectSlug: string | null;
  location: LocalizedText;
  year: number | null;
  isSample: boolean;
};

export type StatisticDTO = { id: string; label: LocalizedText; value: number; prefix: string; suffix: string; icon: string };
export type ClientDTO = { id: string; name: LocalizedText; logo: MediaDTO | null; url: string };
export type CertificateDTO = {
  id: string;
  title: LocalizedText;
  issuer: LocalizedText;
  description: LocalizedText;
  image: MediaDTO | null;
  issueDate: string | null;
  expiryDate: string | null;
  referenceNumber: string;
};

export type ManagementDTO = {
  name: LocalizedText;
  position: LocalizedText;
  heading: LocalizedText;
  excerpt: LocalizedText;
  message: RichContentDTO;
  portrait: MediaDTO | null;
  signature: MediaDTO | null;
  status: ContentStatus;
};

export type PageDTO = {
  key: PageKey;
  status: ContentStatus;
  title: LocalizedText;
  subtitle: LocalizedText;
  heroImage: MediaDTO | null;
  body: RichContentDTO;
  intro: LocalizedText;
  philosophy: LocalizedText;
  vision: LocalizedText;
  mission: LocalizedText;
  values: SectionItemDTO[];
  image: MediaDTO | null;
  highlight: { value: string; label: LocalizedText };
  seo: SeoDTO;
  updatedAt: string | null;
};

export type ActionResult<T = undefined> =
  | ({ ok: true; message?: string } & (T extends undefined ? { data?: undefined } : { data: T }))
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type AdminUserDTO = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

export type ContactMessageDTO = {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  serviceName: string;
  subject: string;
  message: string;
  locale: Locale;
  status: MessageStatus;
  notes: string;
  readAt: string | null;
  createdAt: string;
  notification: { status: string; error: string };
};
