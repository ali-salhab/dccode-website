import "server-only";
import { revalidatePath } from "next/cache";
import { TAGS, type CacheTag } from "@/lib/cache-tags";

/**
 * In-process data cache for public content queries.
 *
 * The site runs as a single Node.js process on one VPS, so an in-memory cache
 * is the simplest correct option: entries are tagged, invalidated immediately
 * by admin mutations, expire after a short TTL as a safety net (e.g. for
 * changes made directly in the database or by the seed script) and are reset
 * on every restart/deploy. Failed queries are never cached.
 */
type Entry = { value: Promise<unknown>; expires: number; tags: readonly string[] };

const TTL_MS = Number(process.env.CONTENT_CACHE_TTL_SECONDS ?? 300) * 1000;
const MAX_ENTRIES = 1000;

const globalStore = globalThis as unknown as { __dccodeCache?: Map<string, Entry> };
const store: Map<string, Entry> = globalStore.__dccodeCache ?? new Map();
globalStore.__dccodeCache = store;

export function cachedQuery<Args extends unknown[], R>(
  fn: (...args: Args) => Promise<R>,
  key: string,
  tags: CacheTag[],
): (...args: Args) => Promise<R> {
  const allTags = [...new Set([...tags, TAGS.all])];
  return (...args: Args) => {
    if (process.env.NODE_ENV === "test" || TTL_MS <= 0) return fn(...args);
    const cacheKey = `${key}:${JSON.stringify(args)}`;
    const now = Date.now();
    const hit = store.get(cacheKey);
    if (hit && hit.expires > now) return hit.value as Promise<R>;
    const value = fn(...args).catch((err) => {
      store.delete(cacheKey);
      throw err;
    });
    store.set(cacheKey, { value, expires: now + TTL_MS, tags: allTags });
    if (store.size > MAX_ENTRIES) {
      for (const [k, e] of store) {
        if (e.expires <= now || store.size > MAX_ENTRIES) store.delete(k);
        if (store.size <= MAX_ENTRIES * 0.8) break;
      }
    }
    return value;
  };
}

/** Drops cached entries carrying any of the tags (and Next's rendered output). */
export function invalidate(tags: CacheTag[]) {
  const set = new Set<string>(tags);
  for (const [k, e] of store) if (e.tags.some((t) => set.has(t))) store.delete(k);
  try {
    revalidatePath("/", "layout");
  } catch {
    /* outside a request context (scripts/tests) */
  }
}

export function clearAllCaches() {
  store.clear();
  try {
    revalidatePath("/", "layout");
  } catch {
    /* noop */
  }
}

export function cacheStats() {
  return { entries: store.size, ttlSeconds: TTL_MS / 1000 };
}
