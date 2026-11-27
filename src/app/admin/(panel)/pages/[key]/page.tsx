import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/common";
import { PageForm } from "@/components/admin/forms/SingletonForms";
import { PAGE_KEYS, type PageKey } from "@/lib/constants";
import { loadPageForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("pages");

export default async function PageEdit({ params }: PageProps<"/admin/pages/[key]">) {
  const { key } = await params;
  if (!(PAGE_KEYS as readonly string[]).includes(key)) notFound();
  if (key === "about") redirect("/admin/about");
  const { t, can, siteName } = await adminPage();
  const data = await loadPageForm(key);
  return (
    <>
      <PageHeader title={t(`pages.keys.${key}`)} description={t(`pages.hints.${key}`)} />
      <PageForm pageKey={key as PageKey} values={data.values} previews={data.previews} canPublish={can.publish} initialStatus={data.values?.status} siteName={siteName} />
    </>
  );
}
