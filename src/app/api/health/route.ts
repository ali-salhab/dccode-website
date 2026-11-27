import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connect";

export const dynamic = "force-dynamic";

/**
 * Liveness/readiness probe. Returns 200 while the Node process is healthy;
 * `?strict=1` also requires the database (503 when it is unreachable).
 */
export async function GET(request: Request) {
  const strict = new URL(request.url).searchParams.get("strict") === "1";
  let db: "up" | "down" = "down";
  try {
    await Promise.race([
      connectDB(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 3000)),
    ]);
    await mongoose.connection.db?.admin().ping();
    db = "up";
  } catch {
    db = "down";
  }
  const body = { status: "ok", db, uptime: Math.round(process.uptime()) };
  return Response.json(body, {
    status: strict && db === "down" ? 503 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
