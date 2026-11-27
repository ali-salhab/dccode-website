"use server";

import { Types } from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import { ContactMessage } from "@/lib/db/models";
import { logAudit } from "@/lib/audit";
import { getSettings } from "@/lib/content/queries";
import { MESSAGE_STATUSES } from "@/lib/constants";
import { notifyContactMessage, verifySmtp } from "@/lib/mail";
import { purgeExpiredMessages } from "@/lib/retention";
import { requestMeta } from "@/lib/utils/request";
import type { ActionResult } from "@/lib/types";
import { ActionError, ok, runAction } from "../action-utils";

function oid(id: string) {
  if (!Types.ObjectId.isValid(id)) throw new ActionError("notFound");
  return new Types.ObjectId(id);
}

export async function setMessageStatus(id: string, status: string): Promise<ActionResult> {
  return runAction("messages:manage", async (user) => {
    const s = z.enum(MESSAGE_STATUSES).parse(status);
    await connectDB();
    const set: Record<string, unknown> = { status: s };
    if (s === "NEW") set.readAt = null;
    else set.readAt = new Date();
    const res = await ContactMessage.updateOne({ _id: oid(id) }, { $set: set });
    if (res.matchedCount === 0) throw new ActionError("notFound");
    const meta = await requestMeta();
    await logAudit({ actor: user, action: "update", entityType: "message", entityId: id, summary: s, ipHash: meta.ipHash });
    return ok();
  });
}

export async function saveMessageNotes(id: string, notes: string): Promise<ActionResult> {
  return runAction("messages:manage", async () => {
    const value = z.string().max(5000).parse(notes);
    await connectDB();
    const res = await ContactMessage.updateOne({ _id: oid(id) }, { $set: { notes: value } });
    if (res.matchedCount === 0) throw new ActionError("notFound");
    return ok();
  });
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  return runAction("messages:manage", async (user) => {
    await connectDB();
    const res = await ContactMessage.deleteOne({ _id: oid(id) });
    if (res.deletedCount === 0) throw new ActionError("notFound");
    const meta = await requestMeta();
    await logAudit({ actor: user, action: "delete", entityType: "message", entityId: id, ipHash: meta.ipHash });
    return ok();
  });
}

export async function bulkMessages(ids: string[], action: "read" | "unread" | "archive" | "delete"): Promise<ActionResult> {
  return runAction("messages:manage", async (user) => {
    const list = z.array(z.string()).max(200).parse(ids).map(oid);
    await connectDB();
    if (action === "delete") await ContactMessage.deleteMany({ _id: { $in: list } });
    else if (action === "archive") await ContactMessage.updateMany({ _id: { $in: list } }, { $set: { status: "ARCHIVED" } });
    else if (action === "read")
      await ContactMessage.updateMany({ _id: { $in: list }, status: "NEW" }, { $set: { status: "READ", readAt: new Date() } });
    else await ContactMessage.updateMany({ _id: { $in: list } }, { $set: { status: "NEW", readAt: null } });
    const meta = await requestMeta();
    await logAudit({ actor: user, action: action === "delete" ? "delete" : "update", entityType: "message", summary: `${action} ×${list.length}`, ipHash: meta.ipHash });
    return ok();
  });
}

export async function resendNotification(id: string): Promise<ActionResult> {
  return runAction("messages:manage", async () => {
    await notifyContactMessage(String(oid(id)));
    await connectDB();
    const msg = await ContactMessage.findById(id).select("notification").lean();
    if (msg?.notification?.status !== "sent") throw new ActionError("emailFailed");
    return ok();
  });
}

export async function testSmtp(): Promise<ActionResult> {
  return runAction("settings:manage", async () => {
    const res = await verifySmtp();
    if (!res.ok) throw new ActionError("emailFailed", { smtp: res.error ?? "" });
    return ok();
  });
}

export async function purgeMessagesNow(): Promise<ActionResult<{ deleted: number }>> {
  return runAction("messages:manage", async (user) => {
    const settings = await getSettings();
    const deleted = await purgeExpiredMessages(settings.contact.retentionDays);
    const meta = await requestMeta();
    await logAudit({ actor: user, action: "purge", entityType: "message", summary: `${deleted} deleted`, ipHash: meta.ipHash });
    return ok({ deleted });
  });
}
