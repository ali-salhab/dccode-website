import type { Role } from "@/lib/constants";

export const PERMISSIONS = [
  "dashboard:view",
  "content:edit",
  "content:publish",
  "content:delete",
  "media:upload",
  "media:edit",
  "media:delete",
  "messages:manage",
  "settings:manage",
  "navigation:manage",
  "seo:manage",
  "audit:view",
  "users:manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const EDITOR: Permission[] = ["dashboard:view", "content:edit", "media:upload", "media:edit"];
const ADMIN: Permission[] = PERMISSIONS.filter((p) => p !== "users:manage");

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  SUPER_ADMIN: new Set(PERMISSIONS),
  ADMIN: new Set(ADMIN),
  EDITOR: new Set(EDITOR),
};

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

/** Roles a given actor may assign. Only super admins manage users at all. */
export function assignableRoles(actorRole: Role): Role[] {
  return actorRole === "SUPER_ADMIN" ? ["SUPER_ADMIN", "ADMIN", "EDITOR"] : [];
}
