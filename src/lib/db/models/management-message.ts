import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  lrich,
  lt,
  mediaRef,
  mediaRefsPlugin,
  statusField,
  type ContentStatus,
  type LocalizedRich,
  type LocalizedText,
} from "./common";

export interface IManagementMessage {
  /** Media ids referenced anywhere in this document (maintained by mediaRefsPlugin). */
  mediaRefs: Types.ObjectId[];
  key: "main";
  name: LocalizedText;
  position: LocalizedText;
  heading: LocalizedText;
  excerpt: LocalizedText;
  message: LocalizedRich;
  portrait: Types.ObjectId | null;
  signature: Types.ObjectId | null;
  status: ContentStatus;
  updatedBy: Types.ObjectId | null;
}

const schema = new Schema<IManagementMessage>(
  {
    key: { type: String, enum: ["main"], default: "main", unique: true },
    name: lt(160),
    position: lt(160),
    heading: lt(200),
    excerpt: lt(800),
    message: lrich(),
    portrait: mediaRef(),
    signature: mediaRef(),
    status: statusField("draft"),
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, minimize: false },
);
schema.plugin(mediaRefsPlugin);

export const ManagementMessage: Model<IManagementMessage> =
  (models.ManagementMessage as Model<IManagementMessage>) ??
  model<IManagementMessage>("ManagementMessage", schema, "management_messages");
