import { Schema, model, models, type Model, type Types } from "mongoose";
import { cta, lt, mediaRef, mediaRefsPlugin, statusField, type ContentStatus, type Cta, type LocalizedText } from "./common";

import { SECTION_KEYS, SECTION_THEMES, type SectionKey, type SectionTheme } from "@/lib/constants";
export { SECTION_KEYS, SECTION_THEMES, type SectionKey, type SectionTheme };

export interface SectionItem {
  icon: string;
  title: LocalizedText;
  description: LocalizedText;
}

export interface IHomeSection {
  /** Media ids referenced anywhere in this document (maintained by mediaRefsPlugin). */
  mediaRefs: Types.ObjectId[];
  key: SectionKey;
  order: number;
  visible: boolean;
  status: ContentStatus;
  theme: SectionTheme;
  eyebrow: LocalizedText;
  heading: LocalizedText;
  description: LocalizedText;
  image: Types.ObjectId | null;
  cta: Cta;
  secondaryCta: Cta;
  items: SectionItem[];
  limit: number;
  updatedBy: Types.ObjectId | null;
}

const itemSchema = new Schema<SectionItem>(
  {
    icon: { type: String, trim: true, default: "", maxlength: 40 },
    title: lt(120),
    description: lt(600),
  },
  { _id: false },
);

const schema = new Schema<IHomeSection>(
  {
    key: { type: String, enum: SECTION_KEYS, required: true, unique: true },
    order: { type: Number, default: 0, index: true },
    visible: { type: Boolean, default: true },
    status: statusField("published"),
    theme: { type: String, enum: SECTION_THEMES, default: "light" },
    eyebrow: lt(120),
    heading: lt(200),
    description: lt(1200),
    image: mediaRef(),
    cta: cta(),
    secondaryCta: cta(),
    items: { type: [itemSchema], default: [] },
    limit: { type: Number, min: 0, max: 24, default: 6 },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);
schema.plugin(mediaRefsPlugin);

export const HomeSection: Model<IHomeSection> =
  (models.HomeSection as Model<IHomeSection>) ?? model<IHomeSection>("HomeSection", schema, "home_sections");
