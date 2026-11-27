import "server-only";
import { connectDB } from "@/lib/db/connect";
import { RateLimit } from "@/lib/db/models";

export type RateLimitResult = { allowed: boolean; remaining: number; resetAt: Date; count: number };

/**
 * Fixed-window rate limiter backed by MongoDB (TTL-indexed), so limits survive
 * restarts without adding Redis to the stack.
 */
export async function consumeRateLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  await connectDB();
  const now = new Date();
  const id = key.slice(0, 200);

  for (let attempt = 0; attempt < 3; attempt++) {
    const existing = await RateLimit.findOneAndUpdate(
      { _id: id, expiresAt: { $gt: now } },
      { $inc: { count: 1 } },
      { returnDocument: "after" },
    ).lean();
    if (existing) {
      return {
        allowed: existing.count <= limit,
        remaining: Math.max(0, limit - existing.count),
        resetAt: existing.expiresAt,
        count: existing.count,
      };
    }
    const resetAt = new Date(now.getTime() + windowSeconds * 1000);
    try {
      // Either there is no record or it has expired but not been reaped yet.
      await RateLimit.findOneAndUpdate(
        { _id: id, expiresAt: { $lte: now } },
        { $set: { count: 1, expiresAt: resetAt } },
        { upsert: true },
      );
      return { allowed: 1 <= limit, remaining: limit - 1, resetAt, count: 1 };
    } catch (err) {
      // Duplicate key: another request created the window concurrently. Retry.
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  }
  return { allowed: false, remaining: 0, resetAt: new Date(now.getTime() + windowSeconds * 1000), count: limit + 1 };
}

export async function peekRateLimit(key: string): Promise<number> {
  await connectDB();
  const doc = await RateLimit.findOne({ _id: key.slice(0, 200), expiresAt: { $gt: new Date() } }).lean();
  return doc?.count ?? 0;
}

export async function resetRateLimit(key: string) {
  await connectDB();
  await RateLimit.deleteOne({ _id: key.slice(0, 200) });
}
