import "server-only";
import type { Types } from "mongoose";
import {
  Certificate,
  Client,
  GalleryItem,
  HeroSlide,
  NavigationItem,
  Project,
  ProjectCategory,
  Service,
  Statistic,
} from "@/lib/db/models";
import { TAGS } from "@/lib/cache-tags";
import {
  categoryInput,
  certificateInput,
  clientInput,
  galleryItemInput,
  heroSlideInput,
  navItemInput,
  projectInput,
  serviceInput,
  statisticInput,
} from "@/lib/validation/content";
import type { CrudConfig } from "./crud";

/* eslint-disable @typescript-eslint/no-explicit-any */
const title = (d: Record<string, any>) => d?.title?.ar || d?.title?.en || "";
const name = (d: Record<string, any>) => d?.name?.ar || d?.name?.en || "";

export const ENTITY_KEYS = [
  "service",
  "project",
  "category",
  "work",
  "statistic",
  "client",
  "certificate",
  "heroSlide",
  "navigation",
] as const;
export type EntityKey = (typeof ENTITY_KEYS)[number];

export const CONFIGS: Record<EntityKey, CrudConfig> = {
  service: {
    entity: "service",
    model: Service as any,
    schema: serviceInput,
    tags: [TAGS.services, TAGS.navigation],
    label: title,
    publishable: true,
  },
  project: {
    entity: "project",
    model: Project as any,
    schema: projectInput,
    tags: [TAGS.projects, TAGS.gallery],
    label: title,
    publishable: true,
    afterDelete: async (id: Types.ObjectId) => {
      await GalleryItem.updateMany({ project: id }, { $set: { project: null } });
    },
  },
  category: {
    entity: "category",
    model: ProjectCategory as any,
    schema: categoryInput,
    tags: [TAGS.categories, TAGS.projects, TAGS.gallery],
    label: name,
    publishable: true,
    beforeDelete: async (id) => {
      const [p, g] = await Promise.all([
        Project.countDocuments({ category: id }),
        GalleryItem.countDocuments({ category: id }),
      ]);
      return p + g > 0 ? "inUse" : null;
    },
  },
  work: {
    entity: "work",
    model: GalleryItem as any,
    schema: galleryItemInput,
    tags: [TAGS.gallery],
    label: title,
    publishable: true,
  },
  statistic: {
    entity: "statistic",
    model: Statistic as any,
    schema: statisticInput,
    tags: [TAGS.stats],
    label: (d) => d?.label?.ar || d?.label?.en || "",
    publishable: true,
  },
  client: {
    entity: "client",
    model: Client as any,
    schema: clientInput,
    tags: [TAGS.clients],
    label: name,
    publishable: true,
  },
  certificate: {
    entity: "certificate",
    model: Certificate as any,
    schema: certificateInput,
    tags: [TAGS.certificates],
    label: title,
    publishable: true,
  },
  heroSlide: {
    entity: "heroSlide",
    model: HeroSlide as any,
    schema: heroSlideInput,
    tags: [TAGS.hero],
    label: (d) => d?.heading?.ar || d?.heading?.en || "",
    publishable: true,
  },
  navigation: {
    entity: "navigation",
    model: NavigationItem as any,
    schema: navItemInput,
    tags: [TAGS.navigation],
    label: (d) => d?.label?.ar || d?.label?.en || d?.href || "",
    publishable: false,
    permissions: { edit: "navigation:manage", publish: "navigation:manage", delete: "navigation:manage" },
    beforeDelete: async (id) => ((await NavigationItem.countDocuments({ parent: id })) > 0 ? "hasChildren" : null),
  },
};

export function getConfig(entity: string): CrudConfig | null {
  return (ENTITY_KEYS as readonly string[]).includes(entity) ? CONFIGS[entity as EntityKey] : null;
}
