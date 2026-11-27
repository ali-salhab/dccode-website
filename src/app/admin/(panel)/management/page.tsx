import { PageHeader } from "@/components/admin/common";
import { ManagementForm } from "@/components/admin/forms/SingletonForms";
import { loadManagementForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("management");

export default async function ManagementAdminPage() {
  const { t, can } = await adminPage();
  const data = await loadManagementForm();
  return (
    <>
      <PageHeader title={t("nav.management")} description={t("management.description")} />
      <ManagementForm values={data.values} previews={data.previews} canPublish={can.publish} initialStatus={data.values?.status} />
    </>
  );
}
