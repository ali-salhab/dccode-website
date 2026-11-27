import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { requirePageUser } from "@/lib/auth/guard";
import { getSettings } from "@/lib/content/queries";
import { tl } from "@/lib/i18n-utils";
import type { Locale } from "@/lib/constants";
import { unreadCount } from "@/server/admin-queries";
import { AdminShell } from "@/components/admin/shell/AdminShell";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  // Server-side session check for every admin page (the proxy redirect is only a convenience).
  const user = await requirePageUser("dashboard:view");
  const [unread, settings, locale, store] = await Promise.all([unreadCount(), getSettings(), getLocale(), cookies()]);
  return (
    <AdminShell
      user={{ name: user.name, email: user.email, role: user.role }}
      unread={unread}
      companyName={tl(settings.companyName, locale as Locale)}
      defaultOpen={store.get("sidebar_state")?.value !== "false"}
    >
      {children}
    </AdminShell>
  );
}
