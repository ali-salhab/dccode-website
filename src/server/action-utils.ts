import "server-only";
import { ZodError } from "zod";
import { AuthError, authorize } from "@/lib/auth/guard";
import type { Permission } from "@/lib/auth/permissions";
import type { SessionUser } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/types";

/** Thrown inside actions for expected, user-facing failures (value = translation key in admin.errors). */
export class ActionError extends Error {
  constructor(
    public readonly key: string,
    public readonly fieldErrors?: Record<string, string>,
  ) {
    super(key);
    this.name = "ActionError";
  }
}

export function zodFieldErrors(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.map(String).join(".") || "form";
    if (!out[path]) out[path] = issue.message;
  }
  return out;
}

function duplicateField(err: unknown): string | null {
  const e = err as { code?: number; keyPattern?: Record<string, unknown> };
  if (e?.code !== 11000) return null;
  return Object.keys(e.keyPattern ?? {})[0] ?? "form";
}

/**
 * Runs a protected Server Action: verifies the session and permission
 * server-side, then maps validation / duplicate / auth errors to a
 * serialisable result. Never trust client-side checks alone.
 */
export async function runAction<T = undefined>(
  permission: Permission | null,
  fn: (user: SessionUser) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    const user = await authorize(permission ?? undefined);
    return await fn(user);
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.code === "UNAUTHENTICATED" ? "unauthenticated" : "forbidden" };
    if (err instanceof ActionError) return { ok: false, error: err.key, fieldErrors: err.fieldErrors };
    if (err instanceof ZodError) return { ok: false, error: "validation", fieldErrors: zodFieldErrors(err) };
    const dup = duplicateField(err);
    if (dup) return { ok: false, error: dup === "slug" ? "slugTaken" : dup === "email" ? "emailTaken" : "duplicate", fieldErrors: { [dup]: "duplicate" } };
    // Next.js control-flow errors (redirect/notFound) must propagate.
    if (err && typeof err === "object" && "digest" in err && typeof (err as { digest?: unknown }).digest === "string") {
      const digest = (err as { digest: string }).digest;
      if (digest.startsWith("NEXT_")) throw err;
    }
    console.error("[action] unexpected error", err);
    return { ok: false, error: "server" };
  }
}

export function ok<T = undefined>(data?: T, message?: string): ActionResult<T> {
  return { ok: true, message, data } as ActionResult<T>;
}
