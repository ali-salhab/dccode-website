import { PageHeader } from "@/components/admin/common";
import { CertificateForm } from "@/components/admin/forms/EntityForms";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("certificates");

export default async function NewCertificatePage() {
  const { t, can } = await adminPage();
  
  return (
    <>
      <PageHeader title={t("certificates.new")} />
      <CertificateForm id={null} values={null} previews={{}} canPublish={can.publish}  />
    </>
  );
}
