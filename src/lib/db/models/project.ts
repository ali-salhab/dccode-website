import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  lrich,
  lt,
  mediaRef,
  mediaRefsPlugin,
  seo,
  statusField,
  type ContentStatus,
  type LocalizedRich,
  type LocalizedText,
  type Seo,
} from "./common";

import { PROJECT_STATUSES, type ProjectStatus } from "@/lib/constants";
export { PROJECT_STATUSES, type ProjectStatus };

export interface IProject {
  /** Media ids referenced anywhere in this document (maintained by mediaRefsPlugin). */
  mediaRefs: Types.ObjectId[];
  title: LocalizedText;
  slug: string;
  excerpt: LocalizedText;
  body: LocalizedRich;
  category: Types.ObjectId | null;
  location: LocalizedText;
  client: { name: LocalizedText; public: boolean };
  startDate: Date | null;
  completionDate: Date | null;
  projectStatus: ProjectStatus;
  area: number | null;
  cover: Types.ObjectId | null;
  gallery: Types.ObjectId[];
  featured: boolean;
  order: number;
  status: ContentStatus;
  /** Demonstration content that must be replaced before launch. Shown with a visible label. */
  isSample: boolean;
  seo: Seo;
  publishedAt: Date | null;
  updatedBy: Types.ObjectId | null;
}

const schema = new Schema<IProject>(
  {
    title: lt(200),
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 120, unique: true },
    excerpt: lt(500),
    body: lrich(),
    category: { type: Schema.Types.ObjectId, ref: "ProjectCategory", default: null, index: true },
    location: lt(160),
    client: {
      name: lt(160),
      public: { type: Boolean, default: false },
    },
    startDate: { type: Date, default: null },
    completionDate: { type: Date, default: null },
    projectStatus: { type: String, enum: PROJECT_STATUSES, default: "completed" },
    area: { type: Number, min: 0, max: 100_000_000, default: null },
    cover: mediaRef(),
    gallery: { type: [{ type: Schema.Types.ObjectId, ref: "Media" }], default: [] },
    featured: { type: Boolean, default: false, index: true },
    order: { type: Number, default: 0, index: true },
    status: statusField("draft"),
    isSample: { type: Boolean, default: false },
    seo: seo(),
    publishedAt: { type: Date, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, minimize: false },
);
schema.index({ status: 1, order: 1 });
schema.index({ status: 1, category: 1, order: 1 });
schema.plugin(mediaRefsPlugin);
schema.pre("save", function () {
  if (this.status === "published" && !this.publishedAt) this.publishedAt = new Date();
});

export const Project: Model<IProject> = (models.Project as Model<IProject>) ?? model<IProject>("Project", schema);
