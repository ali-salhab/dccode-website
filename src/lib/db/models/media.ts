import { Schema, model, models, type Model, type Types } from "mongoose";
import { lt, type LocalizedText } from "./common";

import { MEDIA_FOLDERS, type MediaFolder } from "@/lib/constants";
export { MEDIA_FOLDERS, type MediaFolder };

export interface MediaVariant {
  format: "webp" | "avif";
  width: number;
  height: number;
  key: string;
  url: string;
  size: number;
}

export interface MediaUsage {
  kind: string;
  id: string;
  label: string;
}

export interface IMedia {
  originalName: string;
  filename: string;
  storageKey: string;
  folder: MediaFolder;
  url: string;
  mimeType: string;
  size: number;
  originalSize: number;
  originalFormat: string;
  width: number;
  height: number;
  hasAlpha: boolean;
  alt: LocalizedText;
  variants: MediaVariant[];
  placeholder: string;
  checksum: string;
  uploadedBy: Types.ObjectId | null;
  /** Denormalised usage list, recomputed from content `mediaRefs` after every content save. */
  usage: MediaUsage[];
}

const variantSchema = new Schema<MediaVariant>(
  {
    format: { type: String, enum: ["webp", "avif"], required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    key: { type: String, required: true },
    url: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { _id: false },
);

const schema = new Schema<IMedia>(
  {
    originalName: { type: String, trim: true, maxlength: 255, default: "" },
    filename: { type: String, required: true, maxlength: 255 },
    storageKey: { type: String, required: true, unique: true, maxlength: 400 },
    folder: { type: String, enum: MEDIA_FOLDERS, default: "general", index: true },
    url: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    originalSize: { type: Number, default: 0 },
    originalFormat: { type: String, default: "" },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    hasAlpha: { type: Boolean, default: false },
    alt: lt(300),
    variants: { type: [variantSchema], default: [] },
    placeholder: { type: String, default: "", maxlength: 4000 },
    checksum: { type: String, default: "", index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    usage: {
      type: [new Schema<MediaUsage>({ kind: String, id: String, label: String }, { _id: false })],
      default: [],
    },
  },
  { timestamps: true },
);
schema.index({ originalName: "text", "alt.ar": "text", "alt.en": "text" });
schema.index({ createdAt: -1 });

export const Media: Model<IMedia> = (models.Media as Model<IMedia>) ?? model<IMedia>("Media", schema, "media");
