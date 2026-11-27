"use server";

import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/lib/db/models";
import { hashPassword } from "@/lib/auth/password";
import { revokeUserSessions } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { requestMeta } from "@/lib/utils/request";
import { userCreateInput, userUpdateInput } from "@/lib/validation/content";
import type { ActionResult } from "@/lib/types";
import { ActionError, ok, runAction } from "../action-utils";

async function superAdminCount(excludeId?: Types.ObjectId) {
  return User.countDocuments({ role: "SUPER_ADMIN", active: true, ...(excludeId ? { _id: { $ne: excludeId } } : {}) });
}

export async function createUser(input: unknown): Promise<ActionResult<{ id: string }>> {
  return runAction("users:manage", async (actor) => {
    const data = userCreateInput.parse(input);
    await connectDB();
    const doc = await User.create({
      name: data.name,
      email: data.email,
      role: data.role,
      active: data.active,
      passwordHash: await hashPassword(data.password),
      passwordChangedAt: new Date(),
      createdBy: new Types.ObjectId(actor.id),
    });
    const meta = await requestMeta();
    await logAudit({ actor, action: "create", entityType: "user", entityId: String(doc._id), summary: `${data.email} (${data.role})`, ipHash: meta.ipHash });
    return ok({ id: String(doc._id) });
  });
}

export async function updateUser(id: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  return runAction("users:manage", async (actor) => {
    if (!Types.ObjectId.isValid(id)) throw new ActionError("notFound");
    const data = userUpdateInput.parse(input);
    const oid = new Types.ObjectId(id);
    await connectDB();
    const user = await User.findById(oid);
    if (!user) throw new ActionError("notFound");
    const isSelf = actor.id === id;
    // Prevent lock-out and self privilege changes.
    if (isSelf && (data.role !== user.role || !data.active)) throw new ActionError("cannotChangeSelf");
    if (user.role === "SUPER_ADMIN" && (data.role !== "SUPER_ADMIN" || !data.active) && (await superAdminCount(oid)) === 0) {
      throw new ActionError("lastSuperAdmin");
    }
    let revoke = !data.active || data.role !== user.role;
    user.set({ name: data.name, email: data.email, role: data.role, active: data.active });
    if (data.password) {
      user.passwordHash = await hashPassword(data.password);
      user.passwordChangedAt = new Date();
      user.failedLoginCount = 0;
      user.lockedUntil = null;
      revoke = true;
    }
    await user.save();
    if (revoke && !isSelf) await revokeUserSessions(id);
    const meta = await requestMeta();
    await logAudit({ actor, action: "update", entityType: "user", entityId: id, summary: `${data.email} (${data.role})`, ipHash: meta.ipHash });
    return ok({ id });
  });
}

export async function deleteUser(id: string): Promise<ActionResult> {
  return runAction("users:manage", async (actor) => {
    if (!Types.ObjectId.isValid(id)) throw new ActionError("notFound");
    if (actor.id === id) throw new ActionError("cannotDeleteSelf");
    const oid = new Types.ObjectId(id);
    await connectDB();
    const user = await User.findById(oid);
    if (!user) throw new ActionError("notFound");
    if (user.role === "SUPER_ADMIN" && (await superAdminCount(oid)) === 0) throw new ActionError("lastSuperAdmin");
    await user.deleteOne();
    await revokeUserSessions(id);
    const meta = await requestMeta();
    await logAudit({ actor, action: "delete", entityType: "user", entityId: id, summary: user.email, ipHash: meta.ipHash });
    return ok();
  });
}
