import { PageHeader } from "@/components/admin/common";
import { ServiceForm } from "@/components/admin/forms/EntityForms";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("services");

export default async function NewServicePage() {
  const { t, can, siteName } = await adminPage();
  return (
    <>
      <PageHeader title={t("services.new")} />
      <ServiceForm id={null} values={null} previews={{}} canPublish={can.publish} siteName={siteName} />
    </>
  );
}
