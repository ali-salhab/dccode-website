import { PageHeader } from "@/components/admin/common";
import { PageForm } from "@/components/admin/forms/SingletonForms";
import { loadPageForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("about");

export default async function AboutAdminPage() {
  const { t, can, siteName } = await adminPage();
  const data = await loadPageForm("about");
  return (
    <>
      <PageHeader title={t("nav.about")} description={t("about.description")} />
      <PageForm pageKey="about" values={data.values} previews={data.previews} canPublish={can.publish} initialStatus={data.values?.status} siteName={siteName} />
    </>
  );
}
