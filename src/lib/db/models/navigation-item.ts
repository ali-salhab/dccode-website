import { Schema, model, models, type Model, type Types } from "mongoose";
import { lt, type LocalizedText } from "./common";

import { NAV_KINDS, NAV_LOCATIONS, type NavKind, type NavLocation } from "@/lib/constants";
export { NAV_KINDS, NAV_LOCATIONS, type NavKind, type NavLocation };

/** `services` items automatically list published services as a dropdown. */

export interface INavigationItem {
  location: NavLocation;
  kind: NavKind;
  label: LocalizedText;
  href: string;
  parent: Types.ObjectId | null;
  order: number;
  visible: boolean;
  newTab: boolean;
}

const schema = new Schema<INavigationItem>(
  {
    location: { type: String, enum: NAV_LOCATIONS, required: true, index: true },
    kind: { type: String, enum: NAV_KINDS, default: "link" },
    label: lt(80),
    href: { type: String, trim: true, required: true, maxlength: 500 },
    parent: { type: Schema.Types.ObjectId, ref: "NavigationItem", default: null },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
    newTab: { type: Boolean, default: false },
  },
  { timestamps: true },
);
schema.index({ location: 1, parent: 1, order: 1 });

export const NavigationItem: Model<INavigationItem> =
  (models.NavigationItem as Model<INavigationItem>) ??
  model<INavigationItem>("NavigationItem", schema, "navigation_items");
