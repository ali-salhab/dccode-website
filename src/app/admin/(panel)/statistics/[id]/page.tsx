import { notFound } from "next/navigation";
import { PageHeader, StatusBadge } from "@/components/admin/common";
import { StatisticForm } from "@/components/admin/forms/EntityForms";
import { tl } from "@/lib/i18n-utils";
import { loadEntityForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("statistics");

export default async function EditStatisticPage({ params }: PageProps<"/admin/statistics/[id]">) {
  const { id } = await params;
  const { t, can, locale } = await adminPage();
  const data = await loadEntityForm("statistic", id);
  if (!data) notFound();
  
  return (
    <>
      <PageHeader title={tl(data.values.label, locale) || t("statistics.edit")} actions={<StatusBadge status={data.status} />} />
      <StatisticForm id={id} values={data.values} previews={data.previews} canPublish={can.publish} initialStatus={data.status}  />
    </>
  );
}
