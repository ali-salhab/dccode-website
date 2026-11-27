import "server-only";
import { connectDB } from "@/lib/db/connect";
import { ContactMessage } from "@/lib/db/models";

/**
 * Deletes contact messages older than the configured retention period.
 * Messages still being handled (NEW / IN_PROGRESS) are kept. 0 = keep forever.
 */
export async function purgeExpiredMessages(retentionDays: number): Promise<number> {
  if (!retentionDays || retentionDays <= 0) return 0;
  await connectDB();
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
  const res = await ContactMessage.deleteMany({
    createdAt: { $lt: cutoff },
    status: { $in: ["READ", "RESOLVED", "ARCHIVED"] },
  });
  return res.deletedCount ?? 0;
}
