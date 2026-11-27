import { Schema, model, models, type Model, type Types } from "mongoose";
import { lt, mediaRef, mediaRefsPlugin, type LocalizedText } from "./common";

export interface ISiteSettings {
  /** Media ids referenced anywhere in this document (maintained by mediaRefsPlugin). */
  mediaRefs: Types.ObjectId[];
  key: "site";
  companyName: LocalizedText;
  shortName: string;
  tagline: LocalizedText;
  logo: Types.ObjectId | null;
  logoAlt: Types.ObjectId | null;
  favicon: Types.ObjectId | null;
  colors: { primary: string; secondary: string; accent: string };
  phones: { label: LocalizedText; number: string }[];
  email: string;
  whatsapp: string;
  address: LocalizedText;
  workingHours: LocalizedText;
  mapUrl: string;
  socials: {
    facebook: string;
    instagram: string;
    linkedin: string;
    x: string;
    youtube: string;
    tiktok: string;
    telegram: string;
  };
  defaultLocale: "ar" | "en";
  seo: { title: LocalizedText; description: LocalizedText; image: Types.ObjectId | null; keywords: LocalizedText };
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
  updatedBy: Types.ObjectId | null;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const hex = (def: string) => ({ type: String, match: HEX, default: def });

const schema = new Schema<ISiteSettings>(
  {
    key: { type: String, enum: ["site"], default: "site", unique: true },
    companyName: lt(160),
    shortName: { type: String, trim: true, default: "DC CODE", maxlength: 40 },
    tagline: lt(200),
    logo: mediaRef(),
    logoAlt: mediaRef(),
    favicon: mediaRef(),
    colors: {
      primary: hex("#081321"),
      secondary: hex("#14263D"),
      accent: hex("#C9A66B"),
    },
    phones: {
      type: [new Schema({ label: lt(60), number: { type: String, trim: true, maxlength: 40 } }, { _id: false })],
      default: [],
    },
    email: { type: String, trim: true, lowercase: true, default: "", maxlength: 254 },
    whatsapp: { type: String, trim: true, default: "", maxlength: 20 },
    address: lt(300),
    workingHours: lt(200),
    mapUrl: { type: String, trim: true, default: "", maxlength: 1000 },
    socials: {
      facebook: { type: String, default: "", maxlength: 500 },
      instagram: { type: String, default: "", maxlength: 500 },
      linkedin: { type: String, default: "", maxlength: 500 },
      x: { type: String, default: "", maxlength: 500 },
      youtube: { type: String, default: "", maxlength: 500 },
      tiktok: { type: String, default: "", maxlength: 500 },
      telegram: { type: String, default: "", maxlength: 500 },
    },
    defaultLocale: { type: String, enum: ["ar", "en"], default: "ar" },
    seo: {
      title: lt(120),
      description: lt(320),
      image: mediaRef(),
      keywords: lt(300),
    },
    copyright: lt(200),
    topBar: {
      enabled: { type: Boolean, default: true },
      showPhone: { type: Boolean, default: true },
      showEmail: { type: Boolean, default: true },
      showHours: { type: Boolean, default: true },
      showSocials: { type: Boolean, default: true },
    },
    hero: {
      overlayOpacity: { type: Number, min: 0, max: 0.95, default: 0.62 },
      particlesEnabled: { type: Boolean, default: true },
      particleColor: hex("#C9A66B"),
      particleDensity: { type: Number, min: 0, max: 100, default: 55 },
      particleSpeed: { type: Number, min: 0.1, max: 3, default: 1 },
      parallaxEnabled: { type: Boolean, default: true },
      zoomEnabled: { type: Boolean, default: true },
      slideDuration: { type: Number, min: 4, max: 30, default: 8 },
    },
    contact: {
      formEnabled: { type: Boolean, default: true },
      retentionDays: { type: Number, min: 0, max: 3650, default: 730 },
      whatsappMessage: lt(300),
      privacyNotice: lt(1000),
      successMessage: lt(500),
    },
    footer: {
      about: lt(600),
      showQuickLinks: { type: Boolean, default: true },
      showServices: { type: Boolean, default: true },
      showContact: { type: Boolean, default: true },
      showSocials: { type: Boolean, default: true },
      servicesLimit: { type: Number, min: 0, max: 12, default: 6 },
    },
    quoteCta: {
      enabled: { type: Boolean, default: true },
      label: lt(60),
      href: { type: String, default: "/contact", maxlength: 500 },
    },
    floatingWhatsapp: { type: Boolean, default: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, minimize: false },
);
schema.plugin(mediaRefsPlugin);

export const SiteSettings: Model<ISiteSettings> =
  (models.SiteSettings as Model<ISiteSettings>) ?? model<ISiteSettings>("SiteSettings", schema, "site_settings");
