import "server-only";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { AuditLog } from "@/lib/db/models";
import type { SessionUser } from "@/lib/auth/session";

export type AuditAction =
  | "login"
  | "login_failed"
  | "logout"
  | "create"
  | "update"
  | "delete"
  | "archive"
  | "publish"
  | "unpublish"
  | "reorder"
  | "upload"
  | "replace"
  | "password_change"
  | "settings_update"
  | "purge";

export async function logAudit(entry: {
  actor?: SessionUser | null;
  actorEmail?: string;
  action: AuditAction;
  entityType?: string;
  entityId?: string;
  summary?: string;
  ipHash?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await connectDB();
    await AuditLog.create({
      actor: entry.actor ? new Types.ObjectId(entry.actor.id) : null,
      actorEmail: entry.actor?.email ?? entry.actorEmail ?? "",
      actorRole: entry.actor?.role ?? "",
      action: entry.action,
      entityType: entry.entityType ?? "",
      entityId: entry.entityId ?? "",
      summary: (entry.summary ?? "").slice(0, 500),
      ipHash: entry.ipHash ?? "",
      metadata: entry.metadata ?? null,
    });
  } catch (err) {
    // Audit logging must never break the user-facing operation.
    console.error("[audit] failed to write log", err);
  }
}
