import { PageHeader } from "@/components/admin/common";
import { VisionMissionForm } from "@/components/admin/forms/SingletonForms";
import { loadPageForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("visionMission");

export default async function VisionMissionPage() {
  const { t } = await adminPage();
  const data = await loadPageForm("about");
  const values = data.values ? { vision: data.values.vision, mission: data.values.mission, values: data.values.values } : null;
  return (
    <>
      <PageHeader title={t("nav.visionMission")} description={t("visionMission.description")} />
      <VisionMissionForm values={values} previews={data.previews} />
    </>
  );
}
