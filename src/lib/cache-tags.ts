/** Cache tags used by public data queries and invalidated by admin mutations. */
export const TAGS = {
  all: "content",
  settings: "settings",
  navigation: "navigation",
  sections: "home-sections",
  hero: "hero",
  services: "services",
  projects: "projects",
  categories: "project-categories",
  gallery: "gallery",
  stats: "statistics",
  clients: "clients",
  certificates: "certificates",
  management: "management",
  pages: "pages",
  media: "media",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];
