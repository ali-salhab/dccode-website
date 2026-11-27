import { PageHeader } from "@/components/admin/common";
import { StatisticForm } from "@/components/admin/forms/EntityForms";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("statistics");

export default async function NewStatisticPage() {
  const { t, can } = await adminPage();
  
  return (
    <>
      <PageHeader title={t("statistics.new")} />
      <StatisticForm id={null} values={null} previews={{}} canPublish={can.publish}  />
    </>
  );
}
