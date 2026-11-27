import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/common";
import { SectionForm } from "@/components/admin/forms/SingletonForms";
import { SECTION_KEYS, type SectionKey } from "@/lib/constants";
import { loadSectionForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("sections");

export default async function SectionEditPage({ params }: PageProps<"/admin/sections/[key]">) {
  const { key } = await params;
  if (!(SECTION_KEYS as readonly string[]).includes(key)) notFound();
  if (key === "hero") redirect("/admin/hero");
  const { t, can } = await adminPage();
  const data = await loadSectionForm(key);
  return (
    <>
      <PageHeader title={t(`sections.keys.${key}`)} description={t(`sections.help.${key}`)} />
      <SectionForm
        sectionKey={key as SectionKey}
        values={data.values}
        previews={data.previews}
        canPublish={can.publish}
        initialStatus={data.values?.status}
      />
    </>
  );
}
