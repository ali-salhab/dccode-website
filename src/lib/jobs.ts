/**
 * Background jobs started from instrumentation.ts. This module intentionally
 * avoids `server-only` imports because instrumentation is bundled outside the
 * React Server Components layer.
 */
import mongoose from "mongoose";
import { ContactMessage, SiteSettings } from "./db/models";

async function ensureConnection() {
  if (mongoose.connection.readyState === 1) return;
  if (mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise();
    return;
  }
  await mongoose.connect(process.env.MONGODB_URI!, { serverSelectionTimeoutMS: 8000, maxPoolSize: 2 });
}

export async function runRetentionPurge(): Promise<number> {
  await ensureConnection();
  const settings = await SiteSettings.findOne({ key: "site" }).select("contact.retentionDays").lean();
  const days = settings?.contact?.retentionDays ?? 730;
  if (!days || days <= 0) return 0;
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const res = await ContactMessage.deleteMany({ createdAt: { $lt: cutoff }, status: { $in: ["READ", "RESOLVED", "ARCHIVED"] } });
  return res.deletedCount ?? 0;
}
