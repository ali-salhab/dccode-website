import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  lrich,
  lt,
  localizedText,
  mediaRef,
  mediaRefsPlugin,
  seo,
  statusField,
  type ContentStatus,
  type LocalizedRich,
  type LocalizedText,
  type Seo,
} from "./common";

export interface IService {
  /** Media ids referenced anywhere in this document (maintained by mediaRefsPlugin). */
  mediaRefs: Types.ObjectId[];
  title: LocalizedText;
  slug: string;
  excerpt: LocalizedText;
  body: LocalizedRich;
  cover: Types.ObjectId | null;
  gallery: Types.ObjectId[];
  icon: string;
  features: LocalizedText[];
  order: number;
  featured: boolean;
  status: ContentStatus;
  seo: Seo;
  publishedAt: Date | null;
  updatedBy: Types.ObjectId | null;
}

const schema = new Schema<IService>(
  {
    title: lt(160),
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 120, unique: true },
    excerpt: lt(500),
    body: lrich(),
    cover: mediaRef(),
    gallery: { type: [{ type: Schema.Types.ObjectId, ref: "Media" }], default: [] },
    icon: { type: String, trim: true, default: "", maxlength: 40 },
    features: { type: [localizedText(200)], default: [] },
    order: { type: Number, default: 0, index: true },
    featured: { type: Boolean, default: false, index: true },
    status: statusField("draft"),
    seo: seo(),
    publishedAt: { type: Date, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, minimize: false },
);
schema.index({ status: 1, order: 1 });
schema.plugin(mediaRefsPlugin);
schema.pre("save", function () {
  if (this.status === "published" && !this.publishedAt) this.publishedAt = new Date();
});

export const Service: Model<IService> = (models.Service as Model<IService>) ?? model<IService>("Service", schema);
