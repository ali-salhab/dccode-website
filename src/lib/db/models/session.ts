import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ISession {
  tokenHash: string;
  user: Types.ObjectId;
  expiresAt: Date;
  lastActiveAt: Date;
  ipHash: string;
  userAgent: string;
}

const schema = new Schema<ISession>(
  {
    tokenHash: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    expiresAt: { type: Date, required: true },
    lastActiveAt: { type: Date, required: true },
    ipHash: { type: String, default: "" },
    userAgent: { type: String, default: "", maxlength: 300 },
  },
  { timestamps: true },
);
// MongoDB removes expired sessions automatically.
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session: Model<ISession> = (models.Session as Model<ISession>) ?? model<ISession>("Session", schema);
