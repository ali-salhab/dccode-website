import { PageHeader } from "@/components/admin/common";
import { ActivityTable } from "@/components/admin/ActivityTable";
import { ListPagination } from "@/components/admin/data-table";
import { listAudit } from "@/server/admin-queries";
import { adminPage, parseListQuery } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("activity");

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  const { t } = await adminPage("audit:view");
  const sp = await searchParams;
  const q = parseListQuery(sp);
  const action = typeof sp.action === "string" && /^[a-z_]{2,30}$/.test(sp.action) ? sp.action : undefined;
  const data = await listAudit({ ...q, action });
  return (
    <>
      <PageHeader title={t("nav.activity")} description={t("activity.description")} />
      <ActivityTable rows={data.rows} />
      <ListPagination page={data.page} pages={data.pages} total={data.total} />
    </>
  );
}
