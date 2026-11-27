import "server-only";
import { redirect } from "next/navigation";
import { can, type Permission } from "./permissions";
import { getSession, type SessionUser } from "./session";

export class AuthError extends Error {
  constructor(public readonly code: "UNAUTHENTICATED" | "FORBIDDEN") {
    super(code);
    this.name = "AuthError";
  }
}

/**
 * For Server Actions and Route Handlers: returns the user or throws.
 * Every protected action calls this itself; the proxy is only a convenience.
 */
export async function authorize(permission?: Permission): Promise<SessionUser> {
  const user = await getSession();
  if (!user) throw new AuthError("UNAUTHENTICATED");
  if (permission && !can(user.role, permission)) throw new AuthError("FORBIDDEN");
  return user;
}

/** For admin pages/layouts: redirects to login, or to the dashboard when the role lacks access. */
export async function requirePageUser(permission?: Permission): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect("/admin/login");
  if (permission && !can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}
