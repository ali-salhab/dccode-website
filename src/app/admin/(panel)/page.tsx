import Link from "next/link";
import { Plus, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, StatusBadge } from "@/components/admin/common";
import { DashboardCards } from "@/components/admin/DashboardCards";
import { FormattedDate } from "@/components/admin/FormattedDate";
import { can } from "@/lib/auth/permissions";
import { tl } from "@/lib/i18n-utils";
import { dashboardStats } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("dashboard");

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const { t, user, locale } = await adminPage("dashboard:view");
  const sp = await searchParams;
  const stats = await dashboardStats();

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("dashboard.welcome", { name: user.name.split(" ")[0] ?? "" })}
        description={t("dashboard.subtitle")}
        actions={
          can(user.role, "content:edit") && (
            <>
              <Button variant="outline" asChild>
                <Link href="/admin/services/new">
                  <Plus /> {t("services.new")}
                </Link>
              </Button>
              <Button asChild>
                <Link href="/admin/projects/new">
                  <Plus /> {t("projects.new")}
                </Link>
              </Button>
            </>
          )
        }
      />

      {sp.denied && (
        <p className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <TriangleAlert className="size-4" /> {t("errors.forbidden")}
        </p>
      )}

      {stats.counts.samplesPublished > 0 && (
        <div className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-100">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-semibold">{t("dashboard.samplesTitle", { count: stats.counts.samplesPublished })}</p>
            <p className="mt-1">{t("dashboard.samplesText")}</p>
          </div>
        </div>
      )}

      <DashboardCards counts={stats.counts} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card">
          <h2 className="border-b p-4 font-heading font-bold">{t("dashboard.recent")}</h2>
          {stats.recent.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">{t("dashboard.noRecent")}</p>
          ) : (
            <ul className="divide-y">
              {stats.recent.map((r) => (
                <li key={`${r.type}-${r.href}`}>
                  <Link href={r.href} className="flex items-center gap-3 p-4 hover:bg-muted/40">
                    <span className="w-20 shrink-0 text-xs text-muted-foreground">{t(`dashboard.types.${r.type}`)}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{tl(r.title, locale) || "—"}</span>
                    <StatusBadge status={r.status} />
                    <FormattedDate iso={r.updatedAt} className="hidden w-28 shrink-0 text-end text-xs text-muted-foreground sm:block" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b p-4">
            <h2 className="font-heading font-bold">{t("dashboard.activity")}</h2>
            {can(user.role, "audit:view") && (
              <Link href="/admin/activity" className="text-sm text-primary hover:underline">
                {t("common.viewAll")}
              </Link>
            )}
          </div>
          {stats.activity.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">{t("dashboard.noActivity")}</p>
          ) : (
            <ul className="divide-y">
              {stats.activity.map((a) => (
                <li key={a.id} className="flex items-center gap-3 p-4 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{t.has(`activity.actions.${a.action}`) ? t(`activity.actions.${a.action}`) : a.action}</span>
                    {a.summary && <span className="text-muted-foreground"> · {a.summary}</span>}
                    <span className="block truncate text-xs text-muted-foreground" dir="ltr" style={{ textAlign: "start" }}>
                      {a.actorEmail}
                    </span>
                  </span>
                  <FormattedDate iso={a.createdAt} withTime className="shrink-0 text-xs text-muted-foreground" />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
