import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IAuditLog {
  actor: Types.ObjectId | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  ipHash: string;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
}

const schema = new Schema<IAuditLog>(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    actorEmail: { type: String, default: "" },
    actorRole: { type: String, default: "" },
    action: { type: String, required: true, index: true },
    entityType: { type: String, default: "", index: true },
    entityId: { type: String, default: "" },
    summary: { type: String, default: "", maxlength: 500 },
    ipHash: { type: String, default: "" },
    metadata: { type: Schema.Types.Mixed, default: null },
    createdAt: { type: Date, default: () => new Date() },
  },
  { versionKey: false },
);
// Activity logs are kept for ~400 days.
schema.index({ createdAt: -1 });
schema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 400, name: "audit_ttl" });

export const AuditLog: Model<IAuditLog> =
  (models.AuditLog as Model<IAuditLog>) ?? model<IAuditLog>("AuditLog", schema, "audit_logs");
