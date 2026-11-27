import { PageHeader } from "@/components/admin/common";
import { SectionsManager } from "@/components/admin/SectionsManager";
import { SECTION_KEYS } from "@/lib/constants";
import { SECTION_DEFS } from "@/lib/content/defaults";
import { loadSections } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("sections");

export default async function SectionsPage() {
  const { t, can } = await adminPage();
  const stored = await loadSections();
  const map = new Map(stored.map((s) => [s.key, s]));
  const rows = [...SECTION_KEYS]
    .map((key) => {
      const s = map.get(key);
      return {
        key,
        order: s?.order ?? SECTION_DEFS[key].defaultOrder,
        visible: s?.visible ?? SECTION_DEFS[key].defaultVisible,
        status: s?.status ?? "published",
        heading: s?.heading ?? { ar: "", en: "" },
        exists: Boolean(s),
        autoHide: Boolean(SECTION_DEFS[key].autoHideWhenEmpty),
      };
    })
    .sort((a, b) => a.order - b.order);
  return (
    <>
      <PageHeader title={t("nav.sections")} description={t("sections.description")} />
      <SectionsManager rows={rows} canPublish={can.publish} />
    </>
  );
}
