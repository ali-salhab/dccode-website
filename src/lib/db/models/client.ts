import { Schema, model, models, type Model, type Types } from "mongoose";
import { lt, mediaRef, mediaRefsPlugin, statusField, type ContentStatus, type LocalizedText } from "./common";

export interface IClient {
  /** Media ids referenced anywhere in this document (maintained by mediaRefsPlugin). */
  mediaRefs: Types.ObjectId[];
  name: LocalizedText;
  logo: Types.ObjectId | null;
  url: string;
  order: number;
  status: ContentStatus;
}

const schema = new Schema<IClient>(
  {
    name: lt(160),
    logo: mediaRef(),
    url: { type: String, trim: true, default: "", maxlength: 500 },
    order: { type: Number, default: 0, index: true },
    status: statusField("draft"),
  },
  { timestamps: true },
);
schema.plugin(mediaRefsPlugin);

export const Client: Model<IClient> = (models.Client as Model<IClient>) ?? model<IClient>("Client", schema);
