import { Schema, model, models, type Model, type Types } from "mongoose";

import { MESSAGE_STATUSES, type MessageStatus } from "@/lib/constants";
export { MESSAGE_STATUSES, type MessageStatus };

export const NOTIFY_STATUSES = ["pending", "sent", "failed", "disabled"] as const;
export type NotifyStatus = (typeof NOTIFY_STATUSES)[number];

export interface IContactMessage {
  name: string;
  phone: string;
  email: string;
  company: string;
  service: Types.ObjectId | null;
  serviceName: string;
  subject: string;
  message: string;
  consentAt: Date;
  locale: "ar" | "en";
  status: MessageStatus;
  readAt: Date | null;
  notes: string;
  ipHash: string;
  userAgent: string;
  notification: { status: NotifyStatus; attempts: number; error: string; sentAt: Date | null };
}

const schema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, trim: true, default: "", maxlength: 40 },
    email: { type: String, trim: true, lowercase: true, default: "", maxlength: 254 },
    company: { type: String, trim: true, default: "", maxlength: 160 },
    service: { type: Schema.Types.ObjectId, ref: "Service", default: null },
    serviceName: { type: String, trim: true, default: "", maxlength: 200 },
    subject: { type: String, trim: true, default: "", maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    consentAt: { type: Date, required: true },
    locale: { type: String, enum: ["ar", "en"], default: "ar" },
    status: { type: String, enum: MESSAGE_STATUSES, default: "NEW", index: true },
    readAt: { type: Date, default: null },
    notes: { type: String, default: "", maxlength: 5000 },
    ipHash: { type: String, default: "" },
    userAgent: { type: String, default: "", maxlength: 300 },
    notification: {
      status: { type: String, enum: NOTIFY_STATUSES, default: "pending" },
      attempts: { type: Number, default: 0 },
      error: { type: String, default: "", maxlength: 500 },
      sentAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);
schema.index({ createdAt: -1 });
schema.index({ name: "text", email: "text", subject: "text", message: "text", company: "text" });

export const ContactMessage: Model<IContactMessage> =
  (models.ContactMessage as Model<IContactMessage>) ??
  model<IContactMessage>("ContactMessage", schema, "contact_messages");
