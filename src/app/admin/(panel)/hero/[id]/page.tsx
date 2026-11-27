import { notFound } from "next/navigation";
import { PageHeader, StatusBadge } from "@/components/admin/common";
import { HeroSlideForm } from "@/components/admin/forms/EntityForms";
import { tl } from "@/lib/i18n-utils";
import { loadEntityForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("hero");

export default async function EditHeroSlidePage({ params }: PageProps<"/admin/hero/[id]">) {
  const { id } = await params;
  const { t, can, locale } = await adminPage();
  const data = await loadEntityForm("heroSlide", id);
  if (!data) notFound();
  return (
    <>
      <PageHeader title={tl(data.values.heading, locale).replace(/\*/g, "") || t("hero.edit")} actions={<StatusBadge status={data.status} />} />
      <HeroSlideForm id={id} values={data.values} previews={data.previews} canPublish={can.publish} initialStatus={data.status} />
    </>
  );
}
