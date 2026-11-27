import { notFound } from "next/navigation";
import { PageHeader, StatusBadge } from "@/components/admin/common";
import { ServiceForm } from "@/components/admin/forms/EntityForms";
import { tl } from "@/lib/i18n-utils";
import { loadEntityForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("services");

export default async function EditServicePage({ params }: PageProps<"/admin/services/[id]">) {
  const { id } = await params;
  const { t, can, siteName, locale } = await adminPage();
  const data = await loadEntityForm("service", id);
  if (!data) notFound();
  return (
    <>
      <PageHeader title={tl(data.values.title, locale) || t("services.edit")} actions={<StatusBadge status={data.status} />} />
      <ServiceForm id={id} values={data.values} previews={data.previews} canPublish={can.publish} initialStatus={data.status} siteName={siteName} />
    </>
  );
}
