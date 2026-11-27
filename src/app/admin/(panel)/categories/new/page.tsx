import { PageHeader } from "@/components/admin/common";
import { CategoryForm } from "@/components/admin/forms/EntityForms";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("categories");

export default async function NewCategoryPage() {
  const { t, can } = await adminPage();
  
  return (
    <>
      <PageHeader title={t("categories.new")} />
      <CategoryForm id={null} values={null} previews={{}} canPublish={can.publish}  />
    </>
  );
}
