import { Schema, model, models, type Model, type Types } from "mongoose";

import { ROLES, type Role } from "@/lib/constants";
export { ROLES, type Role };

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  active: boolean;
  locale: "ar" | "en";
  lastLoginAt: Date | null;
  failedLoginCount: number;
  lockedUntil: Date | null;
  passwordChangedAt: Date | null;
  createdBy: Types.ObjectId | null;
}

const schema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, unique: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, default: "EDITOR" },
    active: { type: Boolean, default: true },
    locale: { type: String, enum: ["ar", "en"], default: "ar" },
    lastLoginAt: { type: Date, default: null },
    failedLoginCount: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export const User: Model<IUser> = (models.User as Model<IUser>) ?? model<IUser>("User", schema);
