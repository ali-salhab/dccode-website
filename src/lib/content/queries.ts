import "server-only";
import { cache } from "react";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import {
  Certificate,
  Client,
  GalleryItem,
  HeroSlide,
  HomeSection,
  ManagementMessage,
  NavigationItem,
  Page,
  Project,
  ProjectCategory,
  Service,
  SiteSettings,
  Statistic,
  type ICertificate,
  type IClient,
  type IGalleryItem,
  type IHeroSlide,
  type IHomeSection,
  type IManagementMessage,
  type INavigationItem,
  type IPage,
  type IProject,
  type IProjectCategory,
  type IService,
  type ISiteSettings,
  type IStatistic,
  type Lean,
} from "@/lib/db/models";
import { cachedQuery } from "@/lib/cache";
import { TAGS } from "@/lib/cache-tags";
import { PUBLIC_PAGE_SIZE, SECTION_KEYS, type ContentStatus, type NavLocation, type PageKey } from "@/lib/constants";
import { DEFAULT_SETTINGS, SECTION_DEFS } from "./defaults";
import { iso, idStr, lt, mediaMapFor, pickMedia, pickMediaList, richDTO, seoDTO, type MediaMap } from "./dto";
import type {
  CategoryDTO,
  CertificateDTO,
  ClientDTO,
  GalleryItemDTO,
  HeroSlideDTO,
  HomeSectionDTO,
  ManagementDTO,
  NavItemDTO,
  PageDTO,
  ProjectCardDTO,
  ProjectDTO,
  ServiceCardDTO,
  ServiceDTO,
  SiteSettingsDTO,
  StatisticDTO,
} from "@/lib/types";

type StatusFilter = { status: ContentStatus | { $in: ContentStatus[] } };
const statusFilter = (preview: boolean): StatusFilter =>
  preview ? { status: { $in: ["published", "draft"] } } : { status: "published" };

/* ================================ Settings ================================ */

function settingsDTO(doc: Lean<ISiteSettings>, map: MediaMap): SiteSettingsDTO {
  const d = DEFAULT_SETTINGS;
  return {
    companyName: lt(doc.companyName ?? d.companyName),
    shortName: doc.shortName || d.shortName,
    tagline: lt(doc.tagline),
    logo: pickMedia(map, doc.logo),
    logoAlt: pickMedia(map, doc.logoAlt),
    favicon: pickMedia(map, doc.favicon),
    colors: { ...d.colors, ...(doc.colors ?? {}) },
    phones: (doc.phones ?? []).map((p) => ({ label: lt(p.label), number: p.number })),
    email: doc.email ?? "",
    whatsapp: doc.whatsapp ?? "",
    address: lt(doc.address),
    workingHours: lt(doc.workingHours),
    mapUrl: doc.mapUrl ?? "",
    socials: { ...d.socials, ...(doc.socials ?? {}) },
    defaultLocale: doc.defaultLocale ?? "ar",
    seo: {
      title: lt(doc.seo?.title),
      description: lt(doc.seo?.description),
      keywords: lt(doc.seo?.keywords),
      image: pickMedia(map, doc.seo?.image),
    },
    copyright: lt(doc.copyright),
    topBar: { ...d.topBar, ...(doc.topBar ?? {}) },
    hero: { ...d.hero, ...(doc.hero ?? {}) },
    contact: {
      formEnabled: doc.contact?.formEnabled ?? true,
      retentionDays: doc.contact?.retentionDays ?? d.contact.retentionDays,
      whatsappMessage: lt(doc.contact?.whatsappMessage),
      privacyNotice: lt(doc.contact?.privacyNotice),
      successMessage: lt(doc.contact?.successMessage),
    },
    footer: {
      ...d.footer,
      ...(doc.footer ?? {}),
      about: lt(doc.footer?.about),
    },
    quoteCta: {
      enabled: doc.quoteCta?.enabled ?? true,
      label: lt(doc.quoteCta?.label),
      href: doc.quoteCta?.href || "/contact",
    },
    floatingWhatsapp: doc.floatingWhatsapp ?? true,
  };
}

async function loadSettings(): Promise<SiteSettingsDTO> {
  await connectDB();
  const doc = await SiteSettings.findOne({ key: "site" }).lean<Lean<ISiteSettings>>();
  if (!doc) return DEFAULT_SETTINGS;
  return settingsDTO(doc, await mediaMapFor([doc]));
}
const cachedSettings = cachedQuery(loadSettings, "settings", [TAGS.settings, TAGS.media]);

/** Never throws: falls back to defaults (uncached) so header/footer render even if MongoDB is down. */
export const getSettings = cache(async (): Promise<SiteSettingsDTO> => {
  try {
    return await cachedSettings();
  } catch (err) {
    console.error("[content] settings unavailable, using defaults", err);
    return DEFAULT_SETTINGS;
  }
});

/* =============================== Navigation =============================== */

const DEFAULT_NAV: { href: string; label: { ar: string; en: string }; kind?: "services" }[] = [
  { href: "/", label: { ar: "الرئيسية", en: "Home" } },
  { href: "/about", label: { ar: "من نحن", en: "About" } },
  { href: "/services", label: { ar: "خدماتنا", en: "Services" }, kind: "services" },
  { href: "/projects", label: { ar: "مشاريعنا", en: "Projects" } },
  { href: "/previous-works", label: { ar: "سابقة الأعمال", en: "Previous Works" } },
  { href: "/management", label: { ar: "كلمة الإدارة", en: "Management" } },
  { href: "/contact", label: { ar: "تواصل معنا", en: "Contact" } },
];

function fallbackNav(location: NavLocation): NavItemDTO[] {
  return DEFAULT_NAV.map((n, i) => ({
    id: `default-${i}`,
    kind: "link",
    location,
    label: n.label,
    href: n.href,
    newTab: false,
    children: [],
  }));
}

async function loadNavigation(location: NavLocation): Promise<NavItemDTO[]> {
  {
    await connectDB();
    const [items, total] = await Promise.all([
      NavigationItem.find({ location, visible: true }).sort({ order: 1, createdAt: 1 }).lean<Lean<INavigationItem>[]>(),
      NavigationItem.countDocuments({ location }),
    ]);
    const needsServices = items.some((i) => i.kind === "services") || total === 0;
    const services = needsServices
      ? await Service.find({ status: "published" }).sort({ order: 1 }).limit(12).select("title slug").lean<Lean<IService>[]>()
      : [];
    const serviceChildren = (parentId: string): NavItemDTO[] =>
      services.map((s) => ({
        id: `${parentId}-${String(s._id)}`,
        kind: "link",
        location,
        label: lt(s.title),
        href: `/services/${s.slug}`,
        newTab: false,
        children: [],
      }));

    if (total === 0) {
      return DEFAULT_NAV.map((n, i) => ({
        id: `default-${i}`,
        kind: n.kind ?? "link",
        location,
        label: n.label,
        href: n.href,
        newTab: false,
        children: n.kind === "services" && location === "header" ? serviceChildren(`default-${i}`) : [],
      }));
    }

    const byParent = new Map<string, Lean<INavigationItem>[]>();
    for (const item of items) {
      const p = idStr(item.parent) ?? "root";
      byParent.set(p, [...(byParent.get(p) ?? []), item]);
    }
    const build = (item: Lean<INavigationItem>): NavItemDTO => {
      const id = String(item._id);
      const manual = (byParent.get(id) ?? []).map(build);
      return {
        id,
        kind: item.kind,
        location: item.location,
        label: lt(item.label),
        href: item.href,
        newTab: item.newTab,
        children: item.kind === "services" ? [...manual, ...serviceChildren(id)] : manual,
      };
    };
    return (byParent.get("root") ?? []).map(build);
  }
}
const cachedNavigation = cachedQuery(loadNavigation, "navigation", [TAGS.navigation, TAGS.services]);

export const getNavigation = cache(async (location: NavLocation): Promise<NavItemDTO[]> => {
  try {
    return await cachedNavigation(location);
  } catch (err) {
    console.error("[content] navigation unavailable", err);
    return fallbackNav(location);
  }
});

/* ============================== Home sections ============================= */

function sectionDTO(s: Lean<IHomeSection>, map: MediaMap): HomeSectionDTO {
  return {
    id: String(s._id),
    key: s.key,
    order: s.order,
    visible: s.visible,
    status: s.status,
    theme: s.theme,
    eyebrow: lt(s.eyebrow),
    heading: lt(s.heading),
    description: lt(s.description),
    image: pickMedia(map, s.image),
    cta: { label: lt(s.cta?.label), href: s.cta?.href ?? "" },
    secondaryCta: { label: lt(s.secondaryCta?.label), href: s.secondaryCta?.href ?? "" },
    items: (s.items ?? []).map((it) => ({ icon: it.icon, title: lt(it.title), description: lt(it.description) })),
    limit: s.limit,
  };
}

async function loadHomeSections(preview: boolean): Promise<HomeSectionDTO[]> {
  await connectDB();
  const docs = await HomeSection.find({ visible: true, ...statusFilter(preview) })
    .sort({ order: 1 })
    .lean<Lean<IHomeSection>[]>();
  if (docs.length === 0 && (await HomeSection.estimatedDocumentCount()) === 0) {
    // Not seeded yet: render the registry defaults so the site is never blank.
    return SECTION_KEYS.filter((k) => SECTION_DEFS[k].defaultVisible).map((key) => ({
      id: key,
      key,
      order: SECTION_DEFS[key].defaultOrder,
      visible: true,
      status: "published",
      theme: SECTION_DEFS[key].defaultTheme,
      eyebrow: { ar: "", en: "" },
      heading: { ar: "", en: "" },
      description: { ar: "", en: "" },
      image: null,
      cta: { label: { ar: "", en: "" }, href: "" },
      secondaryCta: { label: { ar: "", en: "" }, href: "" },
      items: [],
      limit: 6,
    }));
  }
  const map = await mediaMapFor(docs);
  return docs.map((d) => sectionDTO(d, map));
}

const cachedHomeSections = cachedQuery(() => loadHomeSections(false), "home-sections", [TAGS.sections, TAGS.media]);
export const getHomeSections = cache((preview = false) => (preview ? loadHomeSections(true) : cachedHomeSections()));

/* ================================== Hero ================================== */

async function loadHeroSlides(preview: boolean): Promise<HeroSlideDTO[]> {
  await connectDB();
  const docs = await HeroSlide.find(statusFilter(preview)).sort({ order: 1, createdAt: 1 }).limit(8).lean<Lean<IHeroSlide>[]>();
  const map = await mediaMapFor(docs);
  return docs.map((s) => ({
    id: String(s._id),
    image: pickMedia(map, s.image),
    eyebrow: lt(s.eyebrow),
    heading: lt(s.heading),
    description: lt(s.description),
    primaryCta: { label: lt(s.primaryCta?.label), href: s.primaryCta?.href ?? "" },
    secondaryCta: { label: lt(s.secondaryCta?.label), href: s.secondaryCta?.href ?? "" },
    overlayOpacity: s.overlayOpacity ?? null,
  }));
}
const cachedHero = cachedQuery(() => loadHeroSlides(false), "hero-slides", [TAGS.hero, TAGS.media]);
export const getHeroSlides = cache((preview = false) => (preview ? loadHeroSlides(true) : cachedHero()));

/* ================================ Services ================================ */

function serviceCard(s: Lean<IService>, map: MediaMap): ServiceCardDTO {
  return {
    id: String(s._id),
    slug: s.slug,
    title: lt(s.title),
    excerpt: lt(s.excerpt),
    icon: s.icon ?? "",
    cover: pickMedia(map, s.cover),
    featured: s.featured,
  };
}

async function loadServices(opts: { limit?: number; featuredFirst?: boolean; preview?: boolean }): Promise<ServiceCardDTO[]> {
  await connectDB();
  const sort: Record<string, 1 | -1> = opts.featuredFirst ? { featured: -1, order: 1 } : { order: 1 };
  const q = Service.find(statusFilter(Boolean(opts.preview)))
    .sort({ ...sort, createdAt: 1 })
    .select("title slug excerpt icon cover featured mediaRefs");
  if (opts.limit) q.limit(opts.limit);
  const docs = await q.lean<Lean<IService>[]>();
  const map = await mediaMapFor(docs.map((d) => ({ cover: d.cover })));
  return docs.map((d) => serviceCard(d, map));
}
const cachedServices = cachedQuery(
  (limit: number, featuredFirst: boolean) => loadServices({ limit, featuredFirst }),
  "services-list",
  [TAGS.services, TAGS.media],
);
export const getServices = cache((limit = 0, featuredFirst = false, preview = false) =>
  preview ? loadServices({ limit, featuredFirst, preview }) : cachedServices(limit, featuredFirst),
);

async function loadServiceBySlug(slug: string, preview: boolean): Promise<ServiceDTO | null> {
  await connectDB();
  const s = await Service.findOne({ slug, ...statusFilter(preview) }).lean<Lean<IService>>();
  if (!s) return null;
  const map = await mediaMapFor([s]);
  return {
    ...serviceCard(s, map),
    body: richDTO(s.body, map),
    gallery: pickMediaList(map, s.gallery),
    features: (s.features ?? []).map(lt),
    seo: seoDTO(s.seo, map),
    status: s.status,
    updatedAt: iso(s.updatedAt) ?? "",
  };
}
const cachedServiceBySlug = cachedQuery((slug: string) => loadServiceBySlug(slug, false), "service-by-slug", [
  TAGS.services,
  TAGS.media,
]);
export const getServiceBySlug = cache((slug: string, preview = false) =>
  /^[a-z0-9-]{1,120}$/.test(slug) ? (preview ? loadServiceBySlug(slug, true) : cachedServiceBySlug(slug)) : Promise.resolve(null),
);

/* ======================== Projects & categories =========================== */

function categoryDTO(c: Lean<IProjectCategory>): CategoryDTO {
  return { id: String(c._id), slug: c.slug, name: lt(c.name), description: lt(c.description) };
}

async function loadCategories(): Promise<CategoryDTO[]> {
  await connectDB();
  const docs = await ProjectCategory.find({ status: "published" }).sort({ order: 1 }).lean<Lean<IProjectCategory>[]>();
  return docs.map(categoryDTO);
}
export const getCategories = cache(cachedQuery(loadCategories, "categories", [TAGS.categories]));

function projectCard(p: Lean<IProject>, map: MediaMap, cats: Map<string, CategoryDTO>): ProjectCardDTO {
  return {
    id: String(p._id),
    slug: p.slug,
    title: lt(p.title),
    excerpt: lt(p.excerpt),
    category: cats.get(idStr(p.category) ?? "") ?? null,
    location: lt(p.location),
    projectStatus: p.projectStatus,
    cover: pickMedia(map, p.cover),
    featured: p.featured,
    isSample: Boolean(p.isSample),
    completionDate: iso(p.completionDate),
  };
}

async function categoryMap(): Promise<Map<string, CategoryDTO>> {
  const cats = await getCategories();
  return new Map(cats.map((c) => [c.id, c]));
}

export type ProjectListOptions = {
  categorySlug?: string;
  page?: number;
  pageSize?: number;
  featured?: boolean;
  excludeId?: string;
  categoryId?: string;
  preview?: boolean;
};

async function loadProjects(opts: ProjectListOptions): Promise<{ items: ProjectCardDTO[]; total: number; pages: number }> {
  await connectDB();
  const cats = await categoryMap();
  const filter: Record<string, unknown> = { ...statusFilter(Boolean(opts.preview)) };
  if (opts.featured) filter.featured = true;
  if (opts.categorySlug) {
    const cat = [...cats.values()].find((c) => c.slug === opts.categorySlug);
    if (!cat) return { items: [], total: 0, pages: 0 };
    filter.category = new Types.ObjectId(cat.id);
  }
  if (opts.categoryId && Types.ObjectId.isValid(opts.categoryId)) filter.category = new Types.ObjectId(opts.categoryId);
  if (opts.excludeId && Types.ObjectId.isValid(opts.excludeId)) filter._id = { $ne: new Types.ObjectId(opts.excludeId) };
  const pageSize = Math.min(Math.max(opts.pageSize ?? PUBLIC_PAGE_SIZE, 1), 48);
  const page = Math.max(opts.page ?? 1, 1);
  const [docs, total] = await Promise.all([
    Project.find(filter)
      .sort({ featured: -1, order: 1, completionDate: -1, createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .select("title slug excerpt category location projectStatus cover featured isSample completionDate")
      .lean<Lean<IProject>[]>(),
    Project.countDocuments(filter),
  ]);
  const map = await mediaMapFor(docs.map((d) => ({ cover: d.cover })));
  return { items: docs.map((d) => projectCard(d, map, cats)), total, pages: Math.ceil(total / pageSize) };
}
const cachedProjects = cachedQuery((key: string) => loadProjects(JSON.parse(key) as ProjectListOptions), "projects-list", [
  TAGS.projects,
  TAGS.categories,
  TAGS.media,
]);
export const getProjects = cache((opts: ProjectListOptions = {}) =>
  opts.preview ? loadProjects(opts) : cachedProjects(JSON.stringify(opts)),
);

async function loadProjectBySlug(slug: string, preview: boolean): Promise<ProjectDTO | null> {
  await connectDB();
  const p = await Project.findOne({ slug, ...statusFilter(preview) }).lean<Lean<IProject>>();
  if (!p) return null;
  const [map, cats] = await Promise.all([mediaMapFor([p]), categoryMap()]);
  return {
    ...projectCard(p, map, cats),
    body: richDTO(p.body, map),
    client: p.client?.public && (p.client.name?.ar || p.client.name?.en) ? lt(p.client.name) : null,
    startDate: iso(p.startDate),
    area: p.area ?? null,
    gallery: pickMediaList(map, p.gallery),
    seo: seoDTO(p.seo, map),
    status: p.status,
    updatedAt: iso(p.updatedAt) ?? "",
  };
}
const cachedProjectBySlug = cachedQuery((slug: string) => loadProjectBySlug(slug, false), "project-by-slug", [
  TAGS.projects,
  TAGS.categories,
  TAGS.media,
]);
export const getProjectBySlug = cache((slug: string, preview = false) =>
  /^[a-z0-9-]{1,120}$/.test(slug) ? (preview ? loadProjectBySlug(slug, true) : cachedProjectBySlug(slug)) : Promise.resolve(null),
);

/* ============================ Previous works ============================== */

async function loadGallery(opts: { categorySlug?: string; page?: number; pageSize?: number; preview?: boolean }) {
  await connectDB();
  const cats = await categoryMap();
  const filter: Record<string, unknown> = { ...statusFilter(Boolean(opts.preview)), image: { $ne: null } };
  if (opts.categorySlug) {
    const cat = [...cats.values()].find((c) => c.slug === opts.categorySlug);
    if (!cat) return { items: [] as GalleryItemDTO[], total: 0, pages: 0 };
    filter.category = new Types.ObjectId(cat.id);
  }
  const pageSize = Math.min(Math.max(opts.pageSize ?? 24, 1), 60);
  const page = Math.max(opts.page ?? 1, 1);
  const [docs, total] = await Promise.all([
    GalleryItem.find(filter)
      .sort({ order: 1, createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate<{ project: { slug: string; status: string } | null }>("project", "slug status")
      .lean<(Lean<Omit<IGalleryItem, "project">> & { project: { slug: string; status: string } | null })[]>(),
    GalleryItem.countDocuments(filter),
  ]);
  const map = await mediaMapFor(docs.map((d) => ({ image: d.image })));
  const items: GalleryItemDTO[] = docs.map((g) => ({
    id: String(g._id),
    title: lt(g.title),
    description: lt(g.description),
    image: pickMedia(map, g.image),
    category: cats.get(idStr(g.category) ?? "") ?? null,
    projectSlug: g.project && g.project.status === "published" ? g.project.slug : null,
    location: lt(g.location),
    year: g.year ?? null,
    isSample: Boolean(g.isSample),
  }));
  return { items, total, pages: Math.ceil(total / pageSize) };
}
const cachedGallery = cachedQuery(
  (key: string) => loadGallery(JSON.parse(key) as { categorySlug?: string; page?: number; pageSize?: number }),
  "gallery-list",
  [TAGS.gallery, TAGS.categories, TAGS.projects, TAGS.media],
);
export const getGalleryItems = cache(
  (opts: { categorySlug?: string; page?: number; pageSize?: number; preview?: boolean } = {}) =>
    opts.preview ? loadGallery(opts) : cachedGallery(JSON.stringify(opts)),
);

/* ====================== Stats, clients, certificates ====================== */

async function loadStatistics(): Promise<StatisticDTO[]> {
  await connectDB();
  const docs = await Statistic.find({ status: "published", verified: true }).sort({ order: 1 }).lean<Lean<IStatistic>[]>();
  return docs.map((s) => ({
    id: String(s._id),
    label: lt(s.label),
    value: s.value,
    prefix: s.prefix ?? "",
    suffix: s.suffix ?? "",
    icon: s.icon ?? "",
  }));
}
export const getStatistics = cache(cachedQuery(loadStatistics, "statistics", [TAGS.stats]));

async function loadClients(): Promise<ClientDTO[]> {
  await connectDB();
  const docs = await Client.find({ status: "published", logo: { $ne: null } }).sort({ order: 1 }).lean<Lean<IClient>[]>();
  const map = await mediaMapFor(docs);
  return docs.map((c) => ({ id: String(c._id), name: lt(c.name), logo: pickMedia(map, c.logo), url: c.url ?? "" }));
}
export const getClients = cache(cachedQuery(loadClients, "clients", [TAGS.clients, TAGS.media]));

async function loadCertificates(): Promise<CertificateDTO[]> {
  await connectDB();
  const docs = await Certificate.find({ status: "published" }).sort({ order: 1 }).lean<Lean<ICertificate>[]>();
  const map = await mediaMapFor(docs);
  return docs.map((c) => ({
    id: String(c._id),
    title: lt(c.title),
    issuer: lt(c.issuer),
    description: lt(c.description),
    image: pickMedia(map, c.image),
    issueDate: iso(c.issueDate),
    expiryDate: iso(c.expiryDate),
    referenceNumber: c.referenceNumber ?? "",
  }));
}
export const getCertificates = cache(cachedQuery(loadCertificates, "certificates", [TAGS.certificates, TAGS.media]));

/* ============================ Management message ========================== */

async function loadManagement(preview: boolean): Promise<ManagementDTO | null> {
  await connectDB();
  const m = await ManagementMessage.findOne({ key: "main", ...statusFilter(preview) }).lean<Lean<IManagementMessage>>();
  if (!m) return null;
  const map = await mediaMapFor([m]);
  return {
    name: lt(m.name),
    position: lt(m.position),
    heading: lt(m.heading),
    excerpt: lt(m.excerpt),
    message: richDTO(m.message, map),
    portrait: pickMedia(map, m.portrait),
    signature: pickMedia(map, m.signature),
    status: m.status,
  };
}
const cachedManagement = cachedQuery(() => loadManagement(false), "management", [TAGS.management, TAGS.media]);
export const getManagementMessage = cache((preview = false) => (preview ? loadManagement(true) : cachedManagement()));

/* ================================== Pages ================================= */

function pageDTO(p: Lean<IPage>, map: MediaMap): PageDTO {
  return {
    key: p.key,
    status: p.status,
    title: lt(p.title),
    subtitle: lt(p.subtitle),
    heroImage: pickMedia(map, p.heroImage),
    body: richDTO(p.body, map),
    intro: lt(p.intro),
    philosophy: lt(p.philosophy),
    vision: lt(p.vision),
    mission: lt(p.mission),
    values: (p.values ?? []).map((v) => ({ icon: v.icon, title: lt(v.title), description: lt(v.description) })),
    image: pickMedia(map, p.image),
    highlight: { value: p.highlight?.value ?? "", label: lt(p.highlight?.label) },
    seo: seoDTO(p.seo, map),
    updatedAt: iso(p.updatedAt),
  };
}

async function loadPage(key: PageKey, preview: boolean): Promise<PageDTO | null> {
  await connectDB();
  const p = await Page.findOne({ key, ...statusFilter(preview) }).lean<Lean<IPage>>();
  if (!p) return null;
  return pageDTO(p, await mediaMapFor([p]));
}
const cachedPage = cachedQuery((key: PageKey) => loadPage(key, false), "page", [TAGS.pages, TAGS.media]);
export const getPage = cache((key: PageKey, preview = false) => (preview ? loadPage(key, true) : cachedPage(key)));

/* ================================= Sitemap ================================ */

async function loadSitemapEntries() {
  await connectDB();
  const [services, projects, pages] = await Promise.all([
    Service.find({ status: "published", "seo.noIndex": { $ne: true } }).select("slug updatedAt").lean<Lean<IService>[]>(),
    Project.find({ status: "published", isSample: { $ne: true }, "seo.noIndex": { $ne: true } }).select("slug updatedAt").lean<Lean<IProject>[]>(),
    Page.find({ status: "published" }).select("key updatedAt seo.noIndex").lean<Lean<IPage>[]>(),
  ]);
  return {
    services: services.map((s) => ({ slug: s.slug, updatedAt: iso(s.updatedAt) })),
    projects: projects.map((p) => ({ slug: p.slug, updatedAt: iso(p.updatedAt) })),
    pages: pages.map((p) => ({ key: p.key, updatedAt: iso(p.updatedAt), noIndex: Boolean(p.seo?.noIndex) })),
  };
}
export const getSitemapEntries = cachedQuery(loadSitemapEntries, "sitemap", [TAGS.services, TAGS.projects, TAGS.pages]);
