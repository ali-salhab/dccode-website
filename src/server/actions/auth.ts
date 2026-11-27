"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/lib/db/models";
import { ADMIN_LOCALE_COOKIE, cookieSecure } from "@/lib/auth/cookie";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { consumeRateLimit, resetRateLimit } from "@/lib/auth/rate-limit";
import { createSession, destroyCurrentSession, getSession, revokeUserSessions } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { requestMeta } from "@/lib/utils/request";
import { loginInput, passwordChangeInput, profileInput } from "@/lib/validation/content";
import type { ActionResult } from "@/lib/types";
import { ActionError, ok, runAction } from "../action-utils";

export type LoginState = { error?: "invalid" | "locked" | "rateLimited" | "server"; email?: string };

const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

function safeNext(next: string): string {
  return next.startsWith("/admin") && !next.startsWith("//") && !next.includes("\\") && !next.startsWith("/admin/login")
    ? next
    : "/admin";
}

/** Login with brute-force protection: per-IP and per-account limits plus temporary lockout. */
export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginInput.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? "",
  });
  const email = String(formData.get("email") ?? "").slice(0, 254);
  if (!parsed.success) return { error: "invalid", email };
  const { password, next } = parsed.data;
  const normalized = parsed.data.email;

  let destination = "/admin";
  try {
    const meta = await requestMeta();
    const [ipLimit, emailLimit] = await Promise.all([
      consumeRateLimit(`login:ip:${meta.ipHash}`, 20, 15 * 60),
      consumeRateLimit(`login:email:${normalized}`, 10, 15 * 60),
    ]);
    if (!ipLimit.allowed || !emailLimit.allowed) {
      await logAudit({ actorEmail: normalized, action: "login_failed", entityType: "auth", summary: "rate limited", ipHash: meta.ipHash });
      return { error: "rateLimited", email };
    }

    await connectDB();
    const user = await User.findOne({ email: normalized }).select("+passwordHash");
    if (user?.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      await verifyPassword(null, password); // keep timing uniform
      return { error: "locked", email };
    }
    const valid = await verifyPassword(user?.active ? user.passwordHash : null, password);
    if (!user || !user.active || !valid) {
      if (user) {
        user.failedLoginCount = (user.failedLoginCount ?? 0) + 1;
        if (user.failedLoginCount >= MAX_FAILURES) {
          user.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
          user.failedLoginCount = 0;
        }
        await user.save();
      }
      await logAudit({ actorEmail: normalized, action: "login_failed", entityType: "auth", ipHash: meta.ipHash });
      return { error: "invalid", email };
    }

    user.failedLoginCount = 0;
    user.lockedUntil = null;
    user.lastLoginAt = new Date();
    await user.save();
    await resetRateLimit(`login:email:${normalized}`);
    await createSession(String(user._id), { ipHash: meta.ipHash, userAgent: meta.userAgent });
    const store = await cookies();
    store.set(ADMIN_LOCALE_COOKIE, user.locale ?? "ar", { path: "/", sameSite: "lax", secure: cookieSecure(), maxAge: 60 * 60 * 24 * 365 });
    await logAudit({
      actor: { id: String(user._id), email: user.email, role: user.role, name: user.name, locale: user.locale, sessionId: "" },
      action: "login",
      entityType: "auth",
      ipHash: meta.ipHash,
    });
    destination = safeNext(next);
  } catch (err) {
    console.error("[auth] login failed", err);
    return { error: "server", email };
  }
  redirect(destination);
}

export async function logout(): Promise<void> {
  const user = await getSession();
  await destroyCurrentSession();
  if (user) {
    const meta = await requestMeta();
    await logAudit({ actor: user, action: "logout", entityType: "auth", ipHash: meta.ipHash });
  }
  redirect("/admin/login");
}

export async function changePassword(input: unknown): Promise<ActionResult> {
  return runAction("dashboard:view", async (actor) => {
    const data = passwordChangeInput.parse(input);
    await connectDB();
    const user = await User.findById(new Types.ObjectId(actor.id)).select("+passwordHash");
    if (!user) throw new ActionError("notFound");
    if (!(await verifyPassword(user.passwordHash, data.currentPassword))) {
      throw new ActionError("wrongPassword", { currentPassword: "wrongPassword" });
    }
    user.passwordHash = await hashPassword(data.newPassword);
    user.passwordChangedAt = new Date();
    await user.save();
    // Sign out every other device; keep this session alive with a fresh one.
    await revokeUserSessions(actor.id);
    const meta = await requestMeta();
    await createSession(actor.id, { ipHash: meta.ipHash, userAgent: meta.userAgent });
    await logAudit({ actor, action: "password_change", entityType: "user", entityId: actor.id, ipHash: meta.ipHash });
    return ok();
  });
}

export async function updateProfile(input: unknown): Promise<ActionResult> {
  return runAction("dashboard:view", async (actor) => {
    const data = profileInput.parse(input);
    await connectDB();
    await User.updateOne({ _id: new Types.ObjectId(actor.id) }, { $set: { name: data.name, locale: data.locale } });
    const store = await cookies();
    store.set(ADMIN_LOCALE_COOKIE, data.locale, { path: "/", sameSite: "lax", secure: cookieSecure(), maxAge: 60 * 60 * 24 * 365 });
    return ok();
  });
}

/** Switches the admin interface language (stored in a cookie and on the user profile). */
export async function setAdminLocale(locale: "ar" | "en"): Promise<ActionResult> {
  return runAction("dashboard:view", async (actor) => {
    const value = locale === "en" ? "en" : "ar";
    const store = await cookies();
    store.set(ADMIN_LOCALE_COOKIE, value, { path: "/", sameSite: "lax", secure: cookieSecure(), maxAge: 60 * 60 * 24 * 365 });
    await connectDB();
    await User.updateOne({ _id: new Types.ObjectId(actor.id) }, { $set: { locale: value } });
    return ok();
  });
}
