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

/** Fixed, code-defined pages whose copy and SEO are editable in the CMS. */
import { PAGE_KEYS, type PageKey } from "@/lib/constants";
export { PAGE_KEYS, type PageKey };

export interface PageValue {
  icon: string;
  title: LocalizedText;
  description: LocalizedText;
}

export interface IPage {
  /** Media ids referenced anywhere in this document (maintained by mediaRefsPlugin). */
  mediaRefs: Types.ObjectId[];
  key: PageKey;
  status: ContentStatus;
  title: LocalizedText;
  subtitle: LocalizedText;
  heroImage: Types.ObjectId | null;
  body: LocalizedRich;
  /* About-page specific structured content */
  intro: LocalizedText;
  philosophy: LocalizedText;
  vision: LocalizedText;
  mission: LocalizedText;
  values: PageValue[];
  image: Types.ObjectId | null;
  highlight: { value: string; label: LocalizedText };
  seo: Seo;
  updatedBy: Types.ObjectId | null;
}

const valueSchema = new Schema<PageValue>(
  { icon: { type: String, default: "", maxlength: 40 }, title: lt(120), description: lt(600) },
  { _id: false },
);

const schema = new Schema<IPage>(
  {
    key: { type: String, enum: PAGE_KEYS, required: true, unique: true },
    status: statusField("published"),
    title: lt(160),
    subtitle: lt(400),
    heroImage: mediaRef(),
    body: lrich(),
    intro: lt(3000),
    philosophy: lt(2000),
    vision: lt(1200),
    mission: lt(1200),
    values: { type: [valueSchema], default: [] },
    image: mediaRef(),
    highlight: {
      value: { type: String, default: "", maxlength: 20 },
      label: lt(60),
    },
    seo: seo(),
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, minimize: false },
);
schema.plugin(mediaRefsPlugin);

export const Page: Model<IPage> = (models.Page as Model<IPage>) ?? model<IPage>("Page", schema);
