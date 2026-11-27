import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { env } from "@/lib/env";

/**
 * Best-effort client IP. Forwarded headers are only trusted when the app runs
 * behind our own Nginx (TRUST_PROXY=true), otherwise they could be spoofed.
 */
export function clientIpFrom(h: Headers): string {
  if (env().TRUST_PROXY) {
    const real = h.get("x-real-ip");
    if (real) return real.trim();
    const fwd = h.get("x-forwarded-for");
    if (fwd) return fwd.split(",")[0]!.trim();
  }
  return "unknown";
}

export async function clientIp(): Promise<string> {
  return clientIpFrom(await headers());
}

/** Keyed hash so raw IP addresses are never stored. */
export function hashIp(ip: string): string {
  return createHmac("sha256", env().AUTH_SECRET).update(`ip:${ip}`).digest("hex").slice(0, 32);
}

export async function requestMeta() {
  const h = await headers();
  const ip = clientIpFrom(h);
  return {
    ip,
    ipHash: hashIp(ip),
    userAgent: (h.get("user-agent") ?? "").slice(0, 300),
  };
}

/** Rejects cross-site requests to mutating Route Handlers (Server Actions have this built in). */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
