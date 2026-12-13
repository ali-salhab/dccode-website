import "server-only";
import { Types, type Model } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import {
  AuditLog,
  Certificate,
  Client,
  ContactMessage,
  GalleryItem,
  HeroSlide,
  HomeSection,
  ManagementMessage,
  Media,
  NavigationItem,
  Page,
  Project,
  ProjectCategory,
  Service,
  SiteSettings,
  Statistic,
  User,
  collectMediaIds,
  type IAuditLog,
  type IContactMessage,
  type IMedia,
  type IUser,
  type Lean,
} from "@/lib/db/models";
import { PAGE_SIZE, type ContentStatus, type PageKey, type SectionKey } from "@/lib/constants";
import { mediaUrl } from "@/lib/media/url";
import { DEFAULT_SETTINGS } from "@/lib/content/defaults";
import { iso, toMediaAdminDTO } from "@/lib/content/dto";
import { escapeRegex, type ListQuery } from "@/lib/validation/common";
import type { AdminUserDTO, ContactMessageDTO, LocalizedText, MediaAdminDTO } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */

export type Paginated<T> = { rows: T[]; total: number; page: number; pages: number };
export type MediaPreviewMap = Record<string, MediaAdminDTO>;

const L = (v: any): LocalizedText => ({ ar: v?.ar ?? "", en: v?.en ?? "" });

/** Converts a lean document into plain form values (ids → strings, dates → YYYY-MM-DD). */
export function toFormValues(input: unknown): any {
  const strip = new Set(["_id", "__v", "mediaRefs", "createdAt", "updatedAt", "updatedBy", "publishedAt", "key", "usage"]);
  const walk = (v: any, depth = 0): any => {
    if (v instanceof Types.ObjectId) return String(v);
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if (Array.isArray(v)) return v.map((x) => walk(x, depth + 1));
    if (v && typeof v === "object") {
      const out: Record<string, any> = {};
      for (const [k, val] of Object.entries(v)) {
        if (depth === 0 && strip.has(k)) continue;
        out[k] = walk(val, depth + 1);
      }
      return out;
    }
    return v;
  };
  return walk(input);
}

export async function mediaPreviews(source: unknown): Promise<MediaPreviewMap> {
  const ids = collectMediaIds(source).filter((id) => Types.ObjectId.isValid(id));
  if (!ids.length) return {};
  await connectDB();
  const docs = await Media.find({ _id: { $in: ids } }).lean<Lean<IMedia>[]>();
  return Object.fromEntries(docs.map((d) => [String(d._id), toMediaAdminDTO(d)]));
}

async function thumbs(ids: (Types.ObjectId | null | undefined)[]): Promise<Map<string, string>> {
  const list = [...new Set(ids.filter(Boolean).map(String))];
  if (!list.length) return new Map();
  const docs = await Media.find({ _id: { $in: list } }).select("variants url").lean<Lean<IMedia>[]>();
  return new Map(
    docs.map((d) => [
      String(d._id),
      mediaUrl(d.variants.filter((v) => v.format === "webp").sort((a, b) => a.width - b.width)[0]?.url ?? d.url),
    ]),
  );
}

function textFilter(q: string, fields: string[]) {
  if (!q) return {};
  const rx = new RegExp(escapeRegex(q), "i");
  return { $or: fields.map((f) => ({ [f]: rx })) };
}

function statusFilterOf(status: string) {
  return ["draft", "published", "archived"].includes(status) ? { status } : { status: { $ne: "archived" } };
}

async function paginate(model: Model<any>, filter: Record<string, unknown>, page: number, sort: Record<string, 1 | -1>, select?: string) {
  const [docs, total] = await Promise.all([
    model.find(filter).sort(sort).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).select(select ?? "").lean<any[]>(),
    model.countDocuments(filter),
  ]);
  return { docs, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/* ============================= Content lists ============================== */

export type ContentRow = {
  id: string;
  title: LocalizedText;
  subtitle?: string;
  slug?: string;
  status: ContentStatus;
  featured?: boolean;
  isSample?: boolean;
  thumb: string | null;
  order: number;
  updatedAt: string;
  extra?: Record<string, string | number | boolean | null>;
};

export async function listServices(q: ListQuery): Promise<Paginated<ContentRow>> {
  await connectDB();
  const filter = { ...statusFilterOf(q.status), ...textFilter(q.q, ["title.ar", "title.en", "slug"]) };
  const { docs, total, pages } = await paginate(Service as any, filter, q.page, { order: 1, createdAt: 1 }, "title slug status featured cover order updatedAt");
  const t = await thumbs(docs.map((d) => d.cover));
  return {
    rows: docs.map((d) => ({
      id: String(d._id),
      title: L(d.title),
      slug: d.slug,
      status: d.status,
      featured: d.featured,
      thumb: t.get(String(d.cover)) ?? null,
      order: d.order,
      updatedAt: iso(d.updatedAt) ?? "",
    })),
    total,
    page: q.page,
    pages,
  };
}

export async function listProjects(q: ListQuery): Promise<Paginated<ContentRow>> {
  await connectDB();
  const filter: Record<string, unknown> = { ...statusFilterOf(q.status), ...textFilter(q.q, ["title.ar", "title.en", "slug", "location.ar", "location.en"]) };
  if (q.category && Types.ObjectId.isValid(q.category)) filter.category = new Types.ObjectId(q.category);
  const { docs, total, pages } = await paginate(
    Project as any,
    filter,
    q.page,
    { order: 1, createdAt: -1 },
    "title slug status featured isSample cover order updatedAt category projectStatus",
  );
  const [t, cats] = await Promise.all([
    thumbs(docs.map((d) => d.cover)),
    ProjectCategory.find({ _id: { $in: docs.map((d) => d.category).filter(Boolean) } }).select("name").lean<any[]>(),
  ]);
  const catMap = new Map(cats.map((c) => [String(c._id), c.name?.ar || c.name?.en]));
  return {
    rows: docs.map((d) => ({
      id: String(d._id),
      title: L(d.title),
      slug: d.slug,
      status: d.status,
      featured: d.featured,
      isSample: d.isSample,
      thumb: t.get(String(d.cover)) ?? null,
      order: d.order,
      updatedAt: iso(d.updatedAt) ?? "",
      extra: { category: catMap.get(String(d.category)) ?? "", projectStatus: d.projectStatus },
    })),
    total,
    page: q.page,
    pages,
  };
}

export async function listCategories(): Promise<(ContentRow & { name: LocalizedText; description: LocalizedText; count: number })[]> {
  await connectDB();
  const [docs, counts] = await Promise.all([
    ProjectCategory.find().sort({ order: 1 }).lean<any[]>(),
    Project.aggregate<{ _id: Types.ObjectId; n: number }>([{ $group: { _id: "$category", n: { $sum: 1 } } }]),
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.n]));
  return docs.map((d) => ({
    id: String(d._id),
    title: L(d.name),
    name: L(d.name),
    description: L(d.description),
    slug: d.slug,
    status: d.status,
    thumb: null,
    order: d.order,
    updatedAt: iso(d.updatedAt) ?? "",
    count: countMap.get(String(d._id)) ?? 0,
  }));
}

export async function listWorks(q: ListQuery): Promise<Paginated<ContentRow>> {
  await connectDB();
  const filter: Record<string, unknown> = { ...statusFilterOf(q.status), ...textFilter(q.q, ["title.ar", "title.en"]) };
  if (q.category && Types.ObjectId.isValid(q.category)) filter.category = new Types.ObjectId(q.category);
  const { docs, total, pages } = await paginate(GalleryItem as any, filter, q.page, { order: 1, createdAt: -1 });
  const t = await thumbs(docs.map((d) => d.image));
  return {
    rows: docs.map((d) => ({
      id: String(d._id),
      title: L(d.title),
      status: d.status,
      isSample: d.isSample,
      thumb: t.get(String(d.image)) ?? null,
      order: d.order,
      updatedAt: iso(d.updatedAt) ?? "",
    })),
    total,
    page: q.page,
    pages,
  };
}

export async function listSimple(entity: "statistic" | "client" | "certificate" | "heroSlide"): Promise<ContentRow[]> {
  await connectDB();
  const model = { statistic: Statistic, client: Client, certificate: Certificate, heroSlide: HeroSlide }[entity] as unknown as Model<any>;
  const docs = await model.find().sort({ order: 1, createdAt: 1 }).lean<any[]>();
  const t = await thumbs(docs.map((d) => d.image ?? d.logo ?? null));
  return docs.map((d) => ({
    id: String(d._id),
    title: L(d.title ?? d.name ?? d.label ?? d.heading),
    status: d.status as ContentStatus,
    thumb: t.get(String(d.image ?? d.logo)) ?? null,
    order: d.order,
    updatedAt: iso(d.updatedAt) ?? "",
    extra: {
      value: d.value !== undefined ? `${d.prefix ?? ""}${d.value}${d.suffix ?? ""}` : null,
      verified: d.verified ?? null,
      url: d.url ?? null,
      issuer: d.issuer ? d.issuer.ar || d.issuer.en || "" : null,
    },
  }));
}

/* ============================== Form loaders ============================== */

const LOADERS: Record<string, Model<any>> = {
  service: Service as any,
  project: Project as any,
  work: GalleryItem as any,
  statistic: Statistic as any,
  client: Client as any,
  certificate: Certificate as any,
  heroSlide: HeroSlide as any,
  category: ProjectCategory as any,
};

export async function loadEntityForm(entity: string, id: string) {
  const model = LOADERS[entity];
  if (!model || !Types.ObjectId.isValid(id)) return null;
  await connectDB();
  const doc = await model.findById(id).lean<any>();
  if (!doc) return null;
  return { values: toFormValues(doc), previews: await mediaPreviews(doc), status: doc.status as ContentStatus, updatedAt: iso(doc.updatedAt) };
}

export async function categoryOptions() {
  await connectDB();
  const docs = await ProjectCategory.find({ status: { $ne: "archived" } }).sort({ order: 1 }).select("name slug").lean<any[]>();
  return docs.map((d) => ({ id: String(d._id), name: L(d.name), slug: d.slug as string }));
}

export async function projectOptions() {
  await connectDB();
  const docs = await Project.find({ status: { $ne: "archived" } }).sort({ order: 1 }).select("title").limit(500).lean<any[]>();
  return docs.map((d) => ({ id: String(d._id), name: L(d.title) }));
}

export async function loadSections() {
  await connectDB();
  const docs = await HomeSection.find().sort({ order: 1 }).lean<any[]>();
  return docs.map((d) => ({ key: d.key as string, order: d.order as number, visible: d.visible as boolean, status: d.status as ContentStatus, heading: L(d.heading), updatedAt: iso(d.updatedAt) }));
}

export async function loadSectionForm(key: string) {
  await connectDB();
  const doc = await HomeSection.findOne({ key: key as SectionKey }).lean<any>();
  return doc ? { values: toFormValues(doc), previews: await mediaPreviews(doc), exists: true } : { values: null, previews: {}, exists: false };
}

export async function loadPageForm(key: string) {
  await connectDB();
  const doc = await Page.findOne({ key: key as PageKey }).lean<any>();
  return doc ? { values: toFormValues(doc), previews: await mediaPreviews(doc), updatedAt: iso(doc.updatedAt) } : { values: null, previews: {}, updatedAt: null };
}

export async function loadManagementForm() {
  await connectDB();
  const doc = await ManagementMessage.findOne({ key: "main" }).lean<any>();
  return doc ? { values: toFormValues(doc), previews: await mediaPreviews(doc) } : { values: null, previews: {} };
}

export async function loadSettingsForm() {
  await connectDB();
  const doc = await SiteSettings.findOne({ key: "site" }).lean<any>();
  const values = doc ? toFormValues(doc) : null;
  return { values, previews: doc ? await mediaPreviews(doc) : {}, defaults: DEFAULT_SETTINGS };
}

export async function loadNavigation() {
  await connectDB();
  const docs = await NavigationItem.find().sort({ location: 1, order: 1, createdAt: 1 }).lean<any[]>();
  return docs.map((d) => ({
    id: String(d._id),
    location: d.location as "header" | "footer",
    kind: d.kind as "link" | "services",
    label: L(d.label),
    href: d.href as string,
    parent: d.parent ? String(d.parent) : null,
    order: d.order as number,
    visible: d.visible as boolean,
    newTab: d.newTab as boolean,
  }));
}

/* ============================ Messages & users ============================ */

export function messageDTO(d: Lean<IContactMessage>): ContactMessageDTO {
  return {
    id: String(d._id),
    name: d.name,
    phone: d.phone,
    email: d.email,
    company: d.company,
    serviceName: d.serviceName,
    subject: d.subject,
    message: d.message,
    locale: d.locale,
    status: d.status,
    notes: d.notes ?? "",
    readAt: iso(d.readAt),
    createdAt: iso(d.createdAt) ?? "",
    notification: { status: d.notification?.status ?? "pending", error: d.notification?.error ?? "" },
  };
}

export async function listMessages(q: ListQuery): Promise<Paginated<ContactMessageDTO>> {
  await connectDB();
  const filter: Record<string, unknown> = {
    ...textFilter(q.q, ["name", "email", "phone", "subject", "company", "message"]),
  };
  if (["NEW", "READ", "IN_PROGRESS", "RESOLVED", "ARCHIVED"].includes(q.status)) filter.status = q.status;
  else filter.status = { $ne: "ARCHIVED" };
  const { docs, total, pages } = await paginate(ContactMessage as any, filter, q.page, { createdAt: -1 });
  return { rows: docs.map(messageDTO), total, page: q.page, pages };
}

export async function loadMessage(id: string) {
  if (!Types.ObjectId.isValid(id)) return null;
  await connectDB();
  const doc = await ContactMessage.findById(id).lean<Lean<IContactMessage>>();
  if (!doc) return null;
  if (doc.status === "NEW") {
    await ContactMessage.updateOne({ _id: doc._id }, { $set: { status: "READ", readAt: new Date() } });
    doc.status = "READ";
  }
  return messageDTO(doc);
}

export function userDTO(u: Lean<IUser>): AdminUserDTO {
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    role: u.role,
    active: u.active,
    lastLoginAt: iso(u.lastLoginAt),
    createdAt: iso(u.createdAt) ?? "",
  };
}

export async function listUsers(): Promise<AdminUserDTO[]> {
  await connectDB();
  const docs = await User.find().sort({ createdAt: 1 }).lean<Lean<IUser>[]>();
  return docs.map(userDTO);
}

export async function loadUser(id: string) {
  if (!Types.ObjectId.isValid(id)) return null;
  await connectDB();
  const u = await User.findById(id).lean<Lean<IUser>>();
  return u ? userDTO(u) : null;
}

export async function listAudit(q: ListQuery & { action?: string; entity?: string }) {
  await connectDB();
  const filter: Record<string, unknown> = { ...textFilter(q.q, ["actorEmail", "summary", "entityType"]) };
  if (q.action) filter.action = q.action;
  if (q.entity) filter.entityType = q.entity;
  const { docs, total, pages } = await paginate(AuditLog as any, filter, q.page, { createdAt: -1 });
  return {
    rows: (docs as Lean<IAuditLog>[]).map((d) => ({
      id: String(d._id),
      actorEmail: d.actorEmail,
      actorRole: d.actorRole,
      action: d.action,
      entityType: d.entityType,
      entityId: d.entityId,
      summary: d.summary,
      createdAt: iso(d.createdAt) ?? "",
    })),
    total,
    page: q.page,
    pages,
  };
}

/* ================================ Dashboard =============================== */

export async function dashboardStats() {
  await connectDB();
  const [
    projectsTotal,
    projectsPublished,
    projectsDraft,
    servicesTotal,
    unread,
    mediaCount,
    samplesPublished,
    recentServices,
    recentProjects,
    recentPages,
    recentWorks,
    activity,
  ] = await Promise.all([
    Project.countDocuments({ status: { $ne: "archived" } }),
    Project.countDocuments({ status: "published" }),
    Project.countDocuments({ status: "draft" }),
    Service.countDocuments({ status: { $ne: "archived" } }),
    ContactMessage.countDocuments({ status: "NEW" }),
    Media.estimatedDocumentCount(),
    Promise.all([
      Project.countDocuments({ status: "published", isSample: true }),
      GalleryItem.countDocuments({ status: "published", isSample: true }),
    ]).then(([a, b]) => a + b),
    Service.find().sort({ updatedAt: -1 }).limit(5).select("title status updatedAt").lean<any[]>(),
    Project.find().sort({ updatedAt: -1 }).limit(5).select("title status updatedAt").lean<any[]>(),
    Page.find().sort({ updatedAt: -1 }).limit(5).select("key title status updatedAt").lean<any[]>(),
    GalleryItem.find().sort({ updatedAt: -1 }).limit(5).select("title status updatedAt").lean<any[]>(),
    AuditLog.find().sort({ createdAt: -1 }).limit(10).lean<Lean<IAuditLog>[]>(),
  ]);

  const recent = [
    ...recentServices.map((d) => ({ type: "service", href: `/admin/services/${d._id}`, title: L(d.title), status: d.status, updatedAt: iso(d.updatedAt) ?? "" })),
    ...recentProjects.map((d) => ({ type: "project", href: `/admin/projects/${d._id}`, title: L(d.title), status: d.status, updatedAt: iso(d.updatedAt) ?? "" })),
    ...recentPages.map((d) => ({ type: "page", href: d.key === "about" ? "/admin/about" : `/admin/pages/${d.key}`, title: L(d.title), status: d.status, updatedAt: iso(d.updatedAt) ?? "" })),
    ...recentWorks.map((d) => ({ type: "work", href: `/admin/works/${d._id}`, title: L(d.title), status: d.status, updatedAt: iso(d.updatedAt) ?? "" })),
  ]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 8);

  return {
    counts: { projectsTotal, projectsPublished, projectsDraft, servicesTotal, unread, mediaCount, samplesPublished },
    recent,
    activity: activity.map((a) => ({
      id: String(a._id),
      actorEmail: a.actorEmail,
      action: a.action,
      entityType: a.entityType,
      summary: a.summary,
      createdAt: iso(a.createdAt) ?? "",
    })),
  };
}

export async function unreadCount(): Promise<number> {
  try {
    await connectDB();
    return await ContactMessage.countDocuments({ status: "NEW" });
  } catch {
    return 0;
  }
}
