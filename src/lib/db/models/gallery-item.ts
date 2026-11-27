import { Schema, model, models, type Model, type Types } from "mongoose";
import { lt, mediaRef, mediaRefsPlugin, statusField, type ContentStatus, type LocalizedText } from "./common";

/** "Previous works" gallery entry (سابقة الأعمال). */
export interface IGalleryItem {
  /** Media ids referenced anywhere in this document (maintained by mediaRefsPlugin). */
  mediaRefs: Types.ObjectId[];
  title: LocalizedText;
  description: LocalizedText;
  image: Types.ObjectId | null;
  category: Types.ObjectId | null;
  project: Types.ObjectId | null;
  location: LocalizedText;
  year: number | null;
  order: number;
  status: ContentStatus;
  isSample: boolean;
  updatedBy: Types.ObjectId | null;
}

const schema = new Schema<IGalleryItem>(
  {
    title: lt(200),
    description: lt(600),
    image: mediaRef(),
    category: { type: Schema.Types.ObjectId, ref: "ProjectCategory", default: null, index: true },
    project: { type: Schema.Types.ObjectId, ref: "Project", default: null },
    location: lt(160),
    year: { type: Number, min: 1950, max: 2100, default: null },
    order: { type: Number, default: 0, index: true },
    status: statusField("draft"),
    isSample: { type: Boolean, default: false },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);
schema.index({ status: 1, category: 1, order: 1 });
schema.plugin(mediaRefsPlugin);

export const GalleryItem: Model<IGalleryItem> =
  (models.GalleryItem as Model<IGalleryItem>) ?? model<IGalleryItem>("GalleryItem", schema, "gallery_items");
