import { PageHeader } from "@/components/admin/common";
import { HeroSlideForm } from "@/components/admin/forms/EntityForms";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("hero");

export default async function NewHeroSlidePage() {
  const { t, can } = await adminPage();
  return (
    <>
      <PageHeader title={t("hero.new")} />
      <HeroSlideForm id={null} values={null} previews={{}} canPublish={can.publish} />
    </>
  );
}
