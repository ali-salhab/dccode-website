/**
 * Session cookie naming. Kept free of `server-only` so the proxy can use it.
 * In production the `__Host-` prefix forces Secure, Path=/ and no Domain.
 */
export function cookieSecure(): boolean {
  const raw = process.env.COOKIE_SECURE;
  if (raw === undefined || raw === "") return process.env.NODE_ENV === "production";
  return ["true", "1", "yes"].includes(raw);
}

export function sessionCookieName(): string {
  return cookieSecure() ? "__Host-dccode_session" : "dccode_session";
}

export const ADMIN_LOCALE_COOKIE = "dccode_admin_locale";
