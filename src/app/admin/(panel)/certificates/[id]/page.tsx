import { notFound } from "next/navigation";
import { PageHeader, StatusBadge } from "@/components/admin/common";
import { CertificateForm } from "@/components/admin/forms/EntityForms";
import { tl } from "@/lib/i18n-utils";
import { loadEntityForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("certificates");

export default async function EditCertificatePage({ params }: PageProps<"/admin/certificates/[id]">) {
  const { id } = await params;
  const { t, can, locale } = await adminPage();
  const data = await loadEntityForm("certificate", id);
  if (!data) notFound();
  
  return (
    <>
      <PageHeader title={tl(data.values.title, locale) || t("certificates.edit")} actions={<StatusBadge status={data.status} />} />
      <CertificateForm id={id} values={data.values} previews={data.previews} canPublish={can.publish} initialStatus={data.status}  />
    </>
  );
}
