/**
 * Server start-up hook. Schedules the daily contact-message retention purge
 * inside the single Node.js process (no extra cron service needed).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV === "test" || process.env.DISABLE_BACKGROUND_JOBS === "true") return;
  if (!process.env.MONGODB_URI) return;

  const run = async () => {
    try {
      const { runRetentionPurge } = await import("./lib/jobs");
      const deleted = await runRetentionPurge();
      if (deleted > 0) console.log(`[retention] deleted ${deleted} expired contact message(s)`);
    } catch (err) {
      console.error("[retention] purge failed", err);
    }
  };

  // First run shortly after start-up, then every 24 hours.
  setTimeout(run, 60_000).unref?.();
  setInterval(run, 24 * 60 * 60 * 1000).unref?.();
}
