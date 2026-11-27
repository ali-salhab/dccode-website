import "server-only";
import { Types, type Model } from "mongoose";
import type { ZodType } from "zod";
import { connectDB } from "@/lib/db/connect";
import { can, type Permission } from "@/lib/auth/permissions";
import type { SessionUser } from "@/lib/auth/session";
import { logAudit, type AuditAction } from "@/lib/audit";
import { invalidate } from "@/lib/cache";
import type { CacheTag } from "@/lib/cache-tags";
import type { ContentStatus } from "@/lib/constants";
import { refreshMediaUsage } from "@/lib/media/service";
import { requestMeta } from "@/lib/utils/request";
import type { ActionResult } from "@/lib/types";
import { ActionError, ok, runAction } from "./action-utils";

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyModel = Model<any>;

export type CrudConfig = {
  entity: string;
  model: AnyModel;
  schema: ZodType;
  tags: CacheTag[];
  /** Short human label for audit entries. */
  label: (data: Record<string, any>) => string;
  /** Maps validated input to Mongoose fields (dates, ObjectIds…). */
  toDoc?: (data: Record<string, any>) => Record<string, unknown>;
  /** Whether the model has a draft/published/archived `status`. */
  publishable?: boolean;
  /** Scope used when reordering (e.g. same navigation location). */
  orderScope?: (doc: Record<string, any>) => Record<string, unknown>;
  /** Return an error key to block deletion (e.g. "inUse"). */
  beforeDelete?: (id: Types.ObjectId) => Promise<string | null>;
  afterDelete?: (id: Types.ObjectId) => Promise<void>;
  permissions?: { edit?: Permission; publish?: Permission; delete?: Permission };
};

const perms = (c: CrudConfig) => ({
  edit: c.permissions?.edit ?? ("content:edit" as Permission),
  publish: c.permissions?.publish ?? ("content:publish" as Permission),
  delete: c.permissions?.delete ?? ("content:delete" as Permission),
});

function toObjectId(id: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) throw new ActionError("notFound");
  return new Types.ObjectId(id);
}

/** Converts ISO date strings and 24-hex ids produced by our Zod schemas into Mongo types. */
export function normalizeRefs(data: Record<string, any>, refKeys: string[] = [], dateKeys: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = { ...data };
  for (const k of refKeys) {
    const v = out[k];
    if (Array.isArray(v)) out[k] = v.map((x) => new Types.ObjectId(String(x)));
    else out[k] = v ? new Types.ObjectId(String(v)) : null;
  }
  for (const k of dateKeys) out[k] = out[k] ? new Date(String(out[k])) : null;
  return out;
}

/**
 * Editors (without `content:publish`) may create and edit content, but the
 * publication state is controlled server-side: new items start as drafts and
 * existing items keep their current status.
 */
/** Only SEO managers may toggle "noindex"; others keep the stored value. */
function guardSeo(user: SessionUser, fields: Record<string, any>, current?: { noIndex?: boolean } | null) {
  if (fields.seo && typeof fields.seo === "object" && !can(user.role, "seo:manage")) {
    fields.seo = { ...fields.seo, noIndex: Boolean(current?.noIndex) };
  }
}

function resolveStatus(user: SessionUser, c: CrudConfig, requested: ContentStatus | undefined, current?: ContentStatus) {
  if (!c.publishable) return undefined;
  if (can(user.role, perms(c).publish)) return requested ?? current ?? "draft";
  return current ?? "draft";
}

async function audit(user: SessionUser, action: AuditAction, c: CrudConfig, id: string, summary: string) {
  const meta = await requestMeta();
  await logAudit({ actor: user, action, entityType: c.entity, entityId: id, summary, ipHash: meta.ipHash });
}

export function crudCreate(c: CrudConfig, input: unknown): Promise<ActionResult<{ id: string }>> {
  return runAction(perms(c).edit, async (user) => {
    const data = c.schema.parse(input) as Record<string, any>;
    await connectDB();
    const fields = c.toDoc ? c.toDoc(data) : data;
    const status = resolveStatus(user, c, data.status);
    if (status) fields.status = status;
    guardSeo(user, fields, null);
    if ("updatedBy" in c.model.schema.paths) fields.updatedBy = new Types.ObjectId(user.id);
    const doc = await new c.model(fields).save();
    const id = String(doc._id);
    await refreshMediaUsage((doc.get("mediaRefs") as Types.ObjectId[] | undefined) ?? []);
    await audit(user, "create", c, id, c.label(data));
    invalidate(c.tags);
    return ok({ id });
  });
}

export function crudUpdate(c: CrudConfig, id: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  return runAction(perms(c).edit, async (user) => {
    const data = c.schema.parse(input) as Record<string, any>;
    await connectDB();
    const doc = await c.model.findById(toObjectId(id));
    if (!doc) throw new ActionError("notFound");
    const before = ((doc.get("mediaRefs") as Types.ObjectId[] | undefined) ?? []).map(String);
    const prevStatus = doc.get("status") as ContentStatus | undefined;
    const fields = c.toDoc ? c.toDoc(data) : data;
    const status = resolveStatus(user, c, data.status, prevStatus);
    if (status) fields.status = status;
    guardSeo(user, fields, doc.get("seo") as { noIndex?: boolean } | null);
    if ("updatedBy" in c.model.schema.paths) fields.updatedBy = new Types.ObjectId(user.id);
    doc.set(fields);
    await doc.save();
    const after = ((doc.get("mediaRefs") as Types.ObjectId[] | undefined) ?? []).map(String);
    await refreshMediaUsage([...before, ...after]);
    const action: AuditAction =
      status && status !== prevStatus ? (status === "published" ? "publish" : status === "archived" ? "archive" : "unpublish") : "update";
    await audit(user, action, c, id, c.label(data));
    invalidate(c.tags);
    return ok({ id });
  });
}

export function crudSetStatus(c: CrudConfig, id: string, status: ContentStatus): Promise<ActionResult> {
  return runAction(perms(c).publish, async (user) => {
    if (!["draft", "published", "archived"].includes(status)) throw new ActionError("validation");
    await connectDB();
    const doc = await c.model.findById(toObjectId(id));
    if (!doc) throw new ActionError("notFound");
    doc.set("status", status);
    await doc.save();
    await audit(user, status === "published" ? "publish" : status === "archived" ? "archive" : "unpublish", c, id, c.label(doc.toObject()));
    invalidate(c.tags);
    return ok();
  });
}

export function crudDelete(c: CrudConfig, id: string): Promise<ActionResult> {
  return runAction(perms(c).delete, async (user) => {
    await connectDB();
    const oid = toObjectId(id);
    const doc = await c.model.findById(oid);
    if (!doc) throw new ActionError("notFound");
    if (c.beforeDelete) {
      const blocked = await c.beforeDelete(oid);
      if (blocked) throw new ActionError(blocked);
    }
    const refs = ((doc.get("mediaRefs") as Types.ObjectId[] | undefined) ?? []).map(String);
    const label = c.label(doc.toObject());
    await doc.deleteOne();
    if (c.afterDelete) await c.afterDelete(oid);
    await refreshMediaUsage(refs);
    await audit(user, "delete", c, id, label);
    invalidate(c.tags);
    return ok();
  });
}

/** Persists a new manual order: `ids` in the desired sequence. */
export function crudReorder(c: CrudConfig, ids: string[], offset = 0): Promise<ActionResult> {
  return runAction(perms(c).edit, async (user) => {
    if (!Array.isArray(ids) || ids.length > 500) throw new ActionError("validation");
    const oids = ids.map(toObjectId);
    await connectDB();
    await c.model.bulkWrite(oids.map((_id, index) => ({ updateOne: { filter: { _id }, update: { $set: { order: Math.max(0, Math.floor(offset)) + index } } } })));
    await audit(user, "reorder", c, "", `${ids.length} items`);
    invalidate(c.tags);
    return ok();
  });
}
