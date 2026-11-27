import type { SectionKey, SectionTheme } from "@/lib/constants";
import type { SiteSettingsDTO } from "@/lib/types";

/**
 * Fallback values used when the database has not been seeded yet, and as the
 * initial values written by the seed script. Everything here is editable in
 * the admin dashboard; nothing is rendered from this file once data exists.
 */
export const DEFAULT_SETTINGS: SiteSettingsDTO = {
  companyName: { ar: "كود العاصمة للمقاولات", en: "DC CODE Contracting" },
  shortName: "DC CODE",
  tagline: { ar: "مقاولات · هندسة · تصميم معماري", en: "Contracting · Engineering · Architecture" },
  logo: null,
  logoAlt: null,
  favicon: null,
  colors: { primary: "#081321", secondary: "#14263D", accent: "#C9A66B" },
  phones: [],
  email: "info@dccodee.com",
  whatsapp: "",
  address: { ar: "سوريا", en: "Syria" },
  workingHours: { ar: "", en: "" },
  mapUrl: "",
  socials: { facebook: "", instagram: "", linkedin: "", x: "", youtube: "", tiktok: "", telegram: "" },
  defaultLocale: "ar",
  seo: {
    title: { ar: "كود العاصمة للمقاولات", en: "DC CODE Contracting" },
    description: {
      ar: "حلول هندسية وإنشائية متكاملة في سوريا: مقاولات عامة، أعمال إنشائية وخرسانية، تصميم معماري وتشطيبات.",
      en: "Integrated engineering and construction solutions in Syria: general contracting, structural and concrete works, architecture and finishing.",
    },
    keywords: { ar: "مقاولات, شركة مقاولات سوريا, تصميم معماري, تشطيبات", en: "contracting, construction Syria, architecture, finishing" },
    image: null,
  },
  copyright: {
    ar: "جميع الحقوق محفوظة",
    en: "All rights reserved",
  },
  topBar: { enabled: true, showPhone: true, showEmail: true, showHours: true, showSocials: true },
  hero: {
    overlayOpacity: 0.62,
    particlesEnabled: true,
    particleColor: "#C9A66B",
    particleDensity: 55,
    particleSpeed: 1,
    parallaxEnabled: true,
    zoomEnabled: true,
    slideDuration: 8,
  },
  contact: {
    formEnabled: true,
    retentionDays: 730,
    whatsappMessage: {
      ar: "مرحباً، أود الاستفسار عن خدماتكم.",
      en: "Hello, I would like to ask about your services.",
    },
    privacyNotice: {
      ar: "أوافق على استخدام بياناتي للتواصل معي بخصوص طلبي فقط، وفق سياسة الخصوصية.",
      en: "I agree that my details are used only to respond to my request, as described in the privacy policy.",
    },
    successMessage: {
      ar: "شكراً لتواصلكم. استلمنا رسالتكم وسيتواصل معكم فريقنا في أقرب وقت.",
      en: "Thank you. We have received your message and our team will get back to you shortly.",
    },
  },
  footer: {
    about: {
      ar: "شركة مقاولات تقدم حلولاً هندسية وإنشائية متكاملة تجمع بين الجودة والابتكار والدقة في التنفيذ.",
      en: "A contracting company delivering integrated engineering and construction solutions built on quality, innovation and precise execution.",
    },
    showQuickLinks: true,
    showServices: true,
    showContact: true,
    showSocials: true,
    servicesLimit: 6,
  },
  quoteCta: { enabled: true, label: { ar: "اطلب عرض سعر", en: "Request a Quote" }, href: "/contact" },
  floatingWhatsapp: true,
};

export type SectionDef = {
  key: SectionKey;
  defaultOrder: number;
  defaultTheme: SectionTheme;
  defaultVisible: boolean;
  fields: {
    eyebrow?: boolean;
    heading?: boolean;
    description?: boolean;
    image?: boolean;
    cta?: boolean;
    secondaryCta?: boolean;
    items?: boolean;
    limit?: boolean;
    theme?: boolean;
  };
  /** Hidden automatically on the public site while there is no data to show. */
  autoHideWhenEmpty?: boolean;
};

/** Typed registry of homepage sections (no arbitrary page builder). */
export const SECTION_DEFS: Record<SectionKey, SectionDef> = {
  hero: { key: "hero", defaultOrder: 0, defaultTheme: "dark", defaultVisible: true, fields: {} },
  about: {
    key: "about",
    defaultOrder: 1,
    defaultTheme: "light",
    defaultVisible: true,
    fields: { eyebrow: true, heading: true, description: true, image: true, cta: true, theme: true },
  },
  services: {
    key: "services",
    defaultOrder: 2,
    defaultTheme: "dark",
    defaultVisible: true,
    fields: { eyebrow: true, heading: true, description: true, cta: true, limit: true, theme: true },
    autoHideWhenEmpty: true,
  },
  whyUs: {
    key: "whyUs",
    defaultOrder: 3,
    defaultTheme: "light",
    defaultVisible: true,
    fields: { eyebrow: true, heading: true, description: true, image: true, items: true, theme: true },
  },
  stats: {
    key: "stats",
    defaultOrder: 4,
    defaultTheme: "dark",
    defaultVisible: true,
    fields: { eyebrow: true, heading: true, description: true, image: true },
    autoHideWhenEmpty: true,
  },
  featuredProjects: {
    key: "featuredProjects",
    defaultOrder: 5,
    defaultTheme: "light",
    defaultVisible: true,
    fields: { eyebrow: true, heading: true, description: true, cta: true, limit: true, theme: true },
    autoHideWhenEmpty: true,
  },
  previousWorks: {
    key: "previousWorks",
    defaultOrder: 6,
    defaultTheme: "dark",
    defaultVisible: true,
    fields: { eyebrow: true, heading: true, description: true, cta: true, limit: true, theme: true },
    autoHideWhenEmpty: true,
  },
  clients: {
    key: "clients",
    defaultOrder: 7,
    defaultTheme: "light",
    defaultVisible: false,
    fields: { eyebrow: true, heading: true, description: true, theme: true },
    autoHideWhenEmpty: true,
  },
  certificates: {
    key: "certificates",
    defaultOrder: 8,
    defaultTheme: "light",
    defaultVisible: false,
    fields: { eyebrow: true, heading: true, description: true, limit: true, theme: true },
    autoHideWhenEmpty: true,
  },
  management: {
    key: "management",
    defaultOrder: 9,
    defaultTheme: "light",
    defaultVisible: true,
    fields: { eyebrow: true, heading: true, cta: true, theme: true },
    autoHideWhenEmpty: true,
  },
  contactCta: {
    key: "contactCta",
    defaultOrder: 10,
    defaultTheme: "dark",
    defaultVisible: true,
    fields: { eyebrow: true, heading: true, description: true, image: true, cta: true, secondaryCta: true },
  },
};
