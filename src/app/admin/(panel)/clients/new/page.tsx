import { PageHeader } from "@/components/admin/common";
import { ClientForm } from "@/components/admin/forms/EntityForms";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("clients");

export default async function NewClientPage() {
  const { t, can } = await adminPage();
  
  return (
    <>
      <PageHeader title={t("clients.new")} />
      <ClientForm id={null} values={null} previews={{}} canPublish={can.publish}  />
    </>
  );
}
