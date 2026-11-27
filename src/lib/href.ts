/**
 * Link helpers without dependencies (safe to import from client components;
 * keeping Zod out of the public JavaScript bundle).
 */
const INTERNAL_PATH = /^\/(?!\/)[A-Za-z0-9\-._~%!$&'()*+,;=:@/?#]*$/;
export const PHONE_PATTERN = /^\+?[0-9\s\-()]{4,30}$/;

/** True for hrefs that are safe to render in links (no javascript:/data:, no protocol-relative). */
export function isSafeHref(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  if (v.startsWith("#")) return /^#[A-Za-z0-9\-_]*$/.test(v);
  if (v.startsWith("/")) return INTERNAL_PATH.test(v);
  if (/^mailto:/i.test(v)) return /^mailto:[^\s<>"]+@[^\s<>"]+$/i.test(v);
  if (/^tel:/i.test(v)) return PHONE_PATTERN.test(v.slice(4));
  try {
    const u = new URL(v);
    return (u.protocol === "https:" || u.protocol === "http:") && Boolean(u.hostname);
  } catch {
    return false;
  }
}

export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}
