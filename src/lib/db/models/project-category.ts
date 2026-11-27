import { Schema, model, models, type Model } from "mongoose";
import { lt, statusField, type ContentStatus, type LocalizedText } from "./common";

export interface IProjectCategory {
  name: LocalizedText;
  slug: string;
  description: LocalizedText;
  order: number;
  status: ContentStatus;
}

const schema = new Schema<IProjectCategory>(
  {
    name: lt(120),
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 80, unique: true },
    description: lt(500),
    order: { type: Number, default: 0, index: true },
    status: statusField("published"),
  },
  { timestamps: true },
);

export const ProjectCategory: Model<IProjectCategory> =
  (models.ProjectCategory as Model<IProjectCategory>) ??
  model<IProjectCategory>("ProjectCategory", schema, "project_categories");
