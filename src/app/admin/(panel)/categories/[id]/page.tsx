import { notFound } from "next/navigation";
import { PageHeader, StatusBadge } from "@/components/admin/common";
import { CategoryForm } from "@/components/admin/forms/EntityForms";
import { tl } from "@/lib/i18n-utils";
import { loadEntityForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("categories");

export default async function EditCategoryPage({ params }: PageProps<"/admin/categories/[id]">) {
  const { id } = await params;
  const { t, can, locale } = await adminPage();
  const data = await loadEntityForm("category", id);
  if (!data) notFound();
  
  return (
    <>
      <PageHeader title={tl(data.values.name, locale) || t("categories.edit")} actions={<StatusBadge status={data.status} />} />
      <CategoryForm id={id} values={data.values} previews={data.previews} canPublish={can.publish} initialStatus={data.status}  />
    </>
  );
}
