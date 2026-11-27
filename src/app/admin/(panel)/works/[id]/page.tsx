import { notFound } from "next/navigation";
import { PageHeader, StatusBadge } from "@/components/admin/common";
import { WorkForm } from "@/components/admin/forms/EntityForms";
import { tl } from "@/lib/i18n-utils";
import { loadEntityForm, categoryOptions, projectOptions } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("works");

export default async function EditWorkPage({ params }: PageProps<"/admin/works/[id]">) {
  const { id } = await params;
  const { t, can, locale } = await adminPage();
  const data = await loadEntityForm("work", id);
  if (!data) notFound();
  const [categories, projects] = await Promise.all([categoryOptions(), projectOptions()]);
  return (
    <>
      <PageHeader title={tl(data.values.title, locale) || t("works.edit")} actions={<StatusBadge status={data.status} />} />
      <WorkForm id={id} values={data.values} previews={data.previews} canPublish={can.publish} initialStatus={data.status} categories={categories} projects={projects} />
    </>
  );
}
