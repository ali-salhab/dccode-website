import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/common";
import { ContentList } from "@/components/admin/ContentList";
import { listSimple } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("statistics");

export default async function StatisticsAdminPage() {
  const { t, can } = await adminPage();
  const all = await listSimple("statistic");
  const data = {
    rows: all.map((r) => ({ ...r, extra: { ...r.extra, verified: r.extra?.verified ? t("common.yes") : t("statistics.unverified") } })),
    page: 1,
    pages: 1,
    total: all.length,
  };
  const newButton = (
    <Button asChild>
      <Link href="/admin/statistics/new">
        <Plus /> {t("statistics.new")}
      </Link>
    </Button>
  );
  return (
    <>
      <PageHeader title={t("nav.statistics")} description={t("statistics.description")} actions={newButton} />
      <ContentList
        entity="statistic"
        basePath="/admin/statistics"
        rows={data.rows}
        page={data.page}
        canPublish={can.publish}
        canDelete={can.delete}
        showThumb={false} extraColumns={[{ header: t("form.value"), key: "value" }, { header: t("form.verified"), key: "verified" }]}
        emptyTitle={t("statistics.empty")}
        emptyAction={newButton}
      />
    </>
  );
}
