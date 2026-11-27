import { Schema, model, models, type Model, type Types } from "mongoose";
import { lt, mediaRef, mediaRefsPlugin, statusField, type ContentStatus, type LocalizedText } from "./common";

export interface ICertificate {
  /** Media ids referenced anywhere in this document (maintained by mediaRefsPlugin). */
  mediaRefs: Types.ObjectId[];
  title: LocalizedText;
  issuer: LocalizedText;
  description: LocalizedText;
  image: Types.ObjectId | null;
  issueDate: Date | null;
  expiryDate: Date | null;
  referenceNumber: string;
  order: number;
  status: ContentStatus;
}

const schema = new Schema<ICertificate>(
  {
    title: lt(200),
    issuer: lt(200),
    description: lt(800),
    image: mediaRef(),
    issueDate: { type: Date, default: null },
    expiryDate: { type: Date, default: null },
    referenceNumber: { type: String, trim: true, default: "", maxlength: 80 },
    order: { type: Number, default: 0, index: true },
    status: statusField("draft"),
  },
  { timestamps: true },
);
schema.plugin(mediaRefsPlugin);

export const Certificate: Model<ICertificate> =
  (models.Certificate as Model<ICertificate>) ?? model<ICertificate>("Certificate", schema);
