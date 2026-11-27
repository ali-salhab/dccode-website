import { Schema, model, models, type Model } from "mongoose";
import { lt, statusField, type ContentStatus, type LocalizedText } from "./common";

export interface IStatistic {
  label: LocalizedText;
  value: number;
  prefix: string;
  suffix: string;
  icon: string;
  order: number;
  /** Only statistics confirmed by the company are ever shown publicly. */
  verified: boolean;
  status: ContentStatus;
}

const schema = new Schema<IStatistic>(
  {
    label: lt(120),
    value: { type: Number, required: true, min: 0, max: 1_000_000_000 },
    prefix: { type: String, default: "", maxlength: 6 },
    suffix: { type: String, default: "+", maxlength: 6 },
    icon: { type: String, default: "", maxlength: 40 },
    order: { type: Number, default: 0, index: true },
    verified: { type: Boolean, default: false },
    status: statusField("draft"),
  },
  { timestamps: true },
);

export const Statistic: Model<IStatistic> =
  (models.Statistic as Model<IStatistic>) ?? model<IStatistic>("Statistic", schema);
