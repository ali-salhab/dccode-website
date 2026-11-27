import { Schema, model, models, type Model, type Types } from "mongoose";
import { cta, lt, mediaRef, mediaRefsPlugin, statusField, type ContentStatus, type Cta, type LocalizedText } from "./common";

export interface IHeroSlide {
  /** Media ids referenced anywhere in this document (maintained by mediaRefsPlugin). */
  mediaRefs: Types.ObjectId[];
  order: number;
  status: ContentStatus;
  image: Types.ObjectId | null;
  eyebrow: LocalizedText;
  heading: LocalizedText;
  description: LocalizedText;
  primaryCta: Cta;
  secondaryCta: Cta;
  /** null = use the global overlay opacity from site settings */
  overlayOpacity: number | null;
  updatedBy: Types.ObjectId | null;
}

const schema = new Schema<IHeroSlide>(
  {
    order: { type: Number, default: 0, index: true },
    status: statusField("draft"),
    image: mediaRef(),
    eyebrow: lt(120),
    heading: lt(160),
    description: lt(600),
    primaryCta: cta(),
    secondaryCta: cta(),
    overlayOpacity: { type: Number, min: 0, max: 0.95, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);
schema.plugin(mediaRefsPlugin);

export const HeroSlide: Model<IHeroSlide> =
  (models.HeroSlide as Model<IHeroSlide>) ?? model<IHeroSlide>("HeroSlide", schema, "hero_slides");
