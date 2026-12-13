/**
 * Version marker appended to stored upload URLs when they are sent to pages.
 * Bump it to make every browser fetch the images again.
 *
 * v2: until 13 Dec 2026 Nginx answered missing uploads with a one-year
 * "immutable" Cache-Control header, so browsers that hit the broken image
 * config kept showing those 404s even after the fix.
 */
export const MEDIA_URL_VERSION = "2";

export function mediaUrl(url: string): string {
  if (!url || !url.startsWith("/")) return url;
  return `${url}${url.includes("?") ? "&" : "?"}v=${MEDIA_URL_VERSION}`;
}
