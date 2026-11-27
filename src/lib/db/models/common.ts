import { Schema, Types, type Model } from "mongoose";

import { CONTENT_STATUSES, type ContentStatus } from "@/lib/constants";
export { LOCALES, CONTENT_STATUSES, type Locale, type ContentStatus } from "@/lib/constants";

export type LocalizedText = { ar: string; en: string };
/** Validated Tiptap/ProseMirror JSON document (see lib/richtext/schema.ts). */
export type RichDoc = { type: "doc"; content?: unknown[] };
export type LocalizedRich = { ar: RichDoc | null; en: RichDoc | null };


export type Timestamps = { createdAt: Date; updatedAt: Date };
export type WithId<T> = T & { _id: Types.ObjectId };
export type Lean<T> = WithId<T> & Timestamps;

export function localizedText(maxlength = 5000) {
  return new Schema<LocalizedText>(
    {
      ar: { type: String, trim: true, default: "", maxlength },
      en: { type: String, trim: true, default: "", maxlength },
    },
    { _id: false },
  );
}

/** A localized text sub-document path with a safe default. */
export function lt(maxlength = 5000) {
  return { type: localizedText(maxlength), default: () => ({ ar: "", en: "" }) };
}

export const localizedRichSchema = new Schema<LocalizedRich>(
  {
    ar: { type: Schema.Types.Mixed, default: null },
    en: { type: Schema.Types.Mixed, default: null },
  },
  { _id: false, minimize: false },
);

export function lrich() {
  return { type: localizedRichSchema, default: () => ({ ar: null, en: null }) };
}

export interface Seo {
  title: LocalizedText;
  description: LocalizedText;
  image: Types.ObjectId | null;
  noIndex: boolean;
}

export const seoSchema = new Schema<Seo>(
  {
    title: lt(120),
    description: lt(320),
    image: { type: Schema.Types.ObjectId, ref: "Media", default: null },
    noIndex: { type: Boolean, default: false },
  },
  { _id: false },
);

export function seo() {
  return { type: seoSchema, default: () => ({}) };
}

export interface Cta {
  label: LocalizedText;
  href: string;
}

export const ctaSchema = new Schema<Cta>(
  {
    label: lt(80),
    href: { type: String, trim: true, default: "", maxlength: 500 },
  },
  { _id: false },
);

export function cta() {
  return { type: ctaSchema, default: () => ({ label: { ar: "", en: "" }, href: "" }) };
}

export function mediaRef() {
  return { type: Schema.Types.ObjectId, ref: "Media", default: null };
}

export function statusField(def: ContentStatus = "draft") {
  return { type: String, enum: CONTENT_STATUSES, default: def, index: true };
}

/* ------------------------------------------------------------------------ */
/* Media reference tracking                                                  */
/* ------------------------------------------------------------------------ */

const MEDIA_KEYS = new Set([
  "image",
  "cover",
  "gallery",
  "logo",
  "logoAlt",
  "favicon",
  "portrait",
  "signature",
  "heroImage",
]);

function isObjectIdLike(v: unknown): v is Types.ObjectId | string {
  if (v instanceof Types.ObjectId) return true;
  return typeof v === "string" && /^[a-f0-9]{24}$/i.test(v);
}

/**
 * Walks a plain content object and returns every Media id it references,
 * including images embedded in rich-text documents.
 */
export function collectMediaIds(input: unknown): string[] {
  const out = new Set<string>();
  const walk = (value: unknown, key: string | null, depth: number) => {
    if (depth > 40 || value == null) return;
    if (key && MEDIA_KEYS.has(key)) {
      if (Array.isArray(value)) {
        for (const v of value) if (isObjectIdLike(v)) out.add(String(v));
      } else if (isObjectIdLike(value)) {
        out.add(String(value));
        return;
      }
    }
    if (Array.isArray(value)) {
      for (const v of value) walk(v, null, depth + 1);
      return;
    }
    if (typeof value === "object" && !(value instanceof Types.ObjectId) && !(value instanceof Date)) {
      const obj = value as Record<string, unknown>;
      if (obj.type === "image" && obj.attrs && typeof obj.attrs === "object") {
        const mid = (obj.attrs as Record<string, unknown>).mediaId;
        if (isObjectIdLike(mid)) out.add(String(mid));
      }
      for (const [k, v] of Object.entries(obj)) {
        if (k === "mediaRefs" || k === "_id" || k === "__v") continue;
        walk(v, k, depth + 1);
      }
    }
  };
  walk(input, null, 0);
  return [...out];
}

/** Adds an indexed `mediaRefs` array that is recomputed on every save. */
export function mediaRefsPlugin(schema: Schema) {
  schema.add({ mediaRefs: { type: [Schema.Types.ObjectId], default: [], index: true } });
  schema.pre("validate", function () {
    const plain = this.toObject({ depopulate: true });
    this.set(
      "mediaRefs",
      collectMediaIds(plain).map((id) => new Types.ObjectId(id)),
    );
  });
}

export function getModel<T>(name: string, factory: () => Model<T>, models: Record<string, unknown>): Model<T> {
  return (models[name] as Model<T> | undefined) ?? factory();
}
