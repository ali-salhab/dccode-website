import { PageHeader } from "@/components/admin/common";
import { ProjectForm } from "@/components/admin/forms/EntityForms";
import { categoryOptions } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("projects");

export default async function NewProjectPage() {
  const { t, can, siteName } = await adminPage();
  const categories = await categoryOptions();
  return (
    <>
      <PageHeader title={t("projects.new")} />
      <ProjectForm id={null} values={null} previews={{}} canPublish={can.publish} categories={categories} siteName={siteName} />
    </>
  );
}
