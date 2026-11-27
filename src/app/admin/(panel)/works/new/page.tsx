import { PageHeader } from "@/components/admin/common";
import { WorkForm } from "@/components/admin/forms/EntityForms";
import { categoryOptions, projectOptions } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("works");

export default async function NewWorkPage() {
  const { t, can } = await adminPage();
  const [categories, projects] = await Promise.all([categoryOptions(), projectOptions()]);
  return (
    <>
      <PageHeader title={t("works.new")} />
      <WorkForm id={null} values={null} previews={{}} canPublish={can.publish} categories={categories} projects={projects} />
    </>
  );
}
