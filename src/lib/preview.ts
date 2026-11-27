import "server-only";
import { draftMode } from "next/headers";
import { getSession } from "@/lib/auth/session";

/**
 * Draft content is only shown when draft mode is enabled (set by the
 * authenticated preview route) AND the visitor still has a valid admin session.
 */
export async function isPreview(): Promise<boolean> {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return false;
  return Boolean(await getSession());
}
