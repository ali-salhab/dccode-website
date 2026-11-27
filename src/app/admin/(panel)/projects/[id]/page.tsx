import { notFound } from "next/navigation";
import { PageHeader, StatusBadge } from "@/components/admin/common";
import { ProjectForm } from "@/components/admin/forms/EntityForms";
import { tl } from "@/lib/i18n-utils";
import { loadEntityForm, categoryOptions } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("projects");

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  const { id } = await params;
  const { t, can, locale, siteName } = await adminPage();
  const data = await loadEntityForm("project", id);
  if (!data) notFound();
  const categories = await categoryOptions();
  return (
    <>
      <PageHeader title={tl(data.values.title, locale) || t("projects.edit")} actions={<StatusBadge status={data.status} />} />
      <ProjectForm id={id} values={data.values} previews={data.previews} canPublish={can.publish} initialStatus={data.status} categories={categories} siteName={siteName} />
    </>
  );
}
