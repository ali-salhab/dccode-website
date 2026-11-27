import "server-only";
import { getLocale, getTranslations } from "next-intl/server";
import { requirePageUser } from "@/lib/auth/guard";
import { can, type Permission } from "@/lib/auth/permissions";
import { getSettings } from "@/lib/content/queries";
import { tl } from "@/lib/i18n-utils";
import type { Locale } from "@/lib/constants";
import { listQuerySchema } from "@/lib/validation/common";

/** Common context for admin pages: authorised user, permissions, translations. */
export async function adminPage(permission: Permission = "content:edit") {
  const user = await requirePageUser(permission);
  const [t, locale, settings] = await Promise.all([getTranslations("admin"), getLocale(), getSettings()]);
  return {
    user,
    t,
    locale: locale as Locale,
    siteName: tl(settings.companyName, locale as Locale),
    can: {
      publish: can(user.role, "content:publish"),
      delete: can(user.role, "content:delete"),
      mediaDelete: can(user.role, "media:delete"),
      seo: can(user.role, "seo:manage"),
    },
  };
}

export function parseListQuery(sp: Record<string, string | string[] | undefined>) {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return listQuerySchema.parse({
    q: first(sp.q),
    page: first(sp.page),
    status: first(sp.status),
    category: first(sp.category),
    folder: first(sp.folder),
  });
}
