import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Session, User } from "@/lib/db/models";
import { env } from "@/lib/env";
import type { Role } from "@/lib/constants";
import { cookieSecure, sessionCookieName } from "./cookie";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  locale: "ar" | "en";
  sessionId: string;
};

const ACTIVITY_WRITE_INTERVAL_MS = 5 * 60 * 1000;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Creates a server-side session and sets the HttpOnly cookie. Call only from Server Actions / Route Handlers. */
export async function createSession(userId: string, meta: { ipHash: string; userAgent: string }) {
  await connectDB();
  const token = randomBytes(32).toString("base64url");
  const maxAgeSeconds = env().SESSION_MAX_AGE_HOURS * 3600;
  const now = new Date();
  await Session.create({
    tokenHash: hashToken(token),
    user: new Types.ObjectId(userId),
    expiresAt: new Date(now.getTime() + maxAgeSeconds * 1000),
    lastActiveAt: now,
    ipHash: meta.ipHash,
    userAgent: meta.userAgent,
  });
  const store = await cookies();
  store.set(sessionCookieName(), token, {
    httpOnly: true,
    secure: cookieSecure(),
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
    priority: "high",
  });
}

/** Resolves the current admin session (memoised per request). */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(sessionCookieName())?.value;
  if (!token || token.length > 128) return null;

  await connectDB();
  const session = await Session.findOne({ tokenHash: hashToken(token) }).lean();
  if (!session) return null;

  const now = Date.now();
  const idleMs = env().SESSION_IDLE_TIMEOUT_MINUTES * 60 * 1000;
  if (session.expiresAt.getTime() <= now || now - session.lastActiveAt.getTime() > idleMs) {
    await Session.deleteOne({ _id: session._id });
    return null;
  }

  const user = await User.findById(session.user).select("name email role active locale passwordChangedAt").lean();
  if (!user || !user.active) return null;

  const createdAt = (session as unknown as { createdAt?: Date }).createdAt;
  if (user.passwordChangedAt && createdAt && user.passwordChangedAt.getTime() > createdAt.getTime() + 1000) {
    await Session.deleteOne({ _id: session._id });
    return null;
  }

  if (now - session.lastActiveAt.getTime() > ACTIVITY_WRITE_INTERVAL_MS) {
    await Session.updateOne({ _id: session._id }, { $set: { lastActiveAt: new Date(now) } });
  }

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    locale: user.locale ?? "ar",
    sessionId: String(session._id),
  };
});

/** Deletes the current session and clears the cookie. */
export async function destroyCurrentSession() {
  const store = await cookies();
  const token = store.get(sessionCookieName())?.value;
  if (token) {
    await connectDB();
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }
  store.delete({ name: sessionCookieName(), path: "/" });
}

/** Revokes every session of a user, optionally keeping one (e.g. after a password change). */
export async function revokeUserSessions(userId: string, exceptSessionId?: string) {
  await connectDB();
  const filter: Record<string, unknown> = { user: new Types.ObjectId(userId) };
  if (exceptSessionId) filter._id = { $ne: new Types.ObjectId(exceptSessionId) };
  await Session.deleteMany(filter);
}
