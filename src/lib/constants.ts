/**
 * Plain constants shared by server (Mongoose models) and client (forms).
 * Keep this file free of server-only imports.
 */

export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ar";

export const CONTENT_STATUSES = ["draft", "published", "archived"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR"] as const;
export type Role = (typeof ROLES)[number];

export const SECTION_KEYS = [
  "hero",
  "about",
  "services",
  "whyUs",
  "stats",
  "featuredProjects",
  "previousWorks",
  "clients",
  "certificates",
  "management",
  "contactCta",
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTION_THEMES = ["dark", "light"] as const;
export type SectionTheme = (typeof SECTION_THEMES)[number];

export const PAGE_KEYS = [
  "home",
  "about",
  "services",
  "projects",
  "previous-works",
  "management",
  "contact",
  "privacy",
  "terms",
] as const;
export type PageKey = (typeof PAGE_KEYS)[number];

export const PROJECT_STATUSES = ["planned", "in_progress", "completed"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const MEDIA_FOLDERS = ["general", "hero", "projects", "services", "clients", "certificates", "branding"] as const;
export type MediaFolder = (typeof MEDIA_FOLDERS)[number];

export const MESSAGE_STATUSES = ["NEW", "READ", "IN_PROGRESS", "RESOLVED", "ARCHIVED"] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export const NAV_LOCATIONS = ["header", "footer"] as const;
export type NavLocation = (typeof NAV_LOCATIONS)[number];

export const NAV_KINDS = ["link", "services"] as const;
export type NavKind = (typeof NAV_KINDS)[number];

/** Icons that editors may choose for services, values and feature highlights. */
export const ICON_NAMES = [
  "building",
  "building-2",
  "hard-hat",
  "hammer",
  "wrench",
  "ruler",
  "compass",
  "drafting-compass",
  "layers",
  "construction",
  "factory",
  "home",
  "paint-roller",
  "zap",
  "plug",
  "fan",
  "droplets",
  "route",
  "shield-check",
  "badge-check",
  "award",
  "clock",
  "users",
  "lightbulb",
  "target",
  "eye",
  "gem",
  "handshake",
  "leaf",
  "settings",
  "trending-up",
  "briefcase",
  "map-pin",
  "truck",
  "pickaxe",
  "brick-wall",
] as const;
export type IconName = (typeof ICON_NAMES)[number];

export const PAGE_SIZE = 20;
export const PUBLIC_PAGE_SIZE = 12;
