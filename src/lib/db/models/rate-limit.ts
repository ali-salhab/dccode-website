import { Schema, model, models, type Model } from "mongoose";

export interface IRateLimit {
  _id: string;
  count: number;
  expiresAt: Date;
}

const schema = new Schema<IRateLimit>(
  {
    _id: { type: String, required: true },
    count: { type: Number, required: true, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimit: Model<IRateLimit> =
  (models.RateLimit as Model<IRateLimit>) ?? model<IRateLimit>("RateLimit", schema, "rate_limits");
