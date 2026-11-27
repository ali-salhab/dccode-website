import { PageHeader } from "@/components/admin/common";
import { NavigationManager } from "@/components/admin/NavigationManager";
import { loadNavigation } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("navigation");

export default async function NavigationPage({ searchParams }: PageProps<"/admin/navigation">) {
  const { t } = await adminPage("navigation:manage");
  const sp = await searchParams;
  const items = await loadNavigation();
  return (
    <>
      <PageHeader title={t("nav.navigation")} description={t("navigation.description")} />
      <NavigationManager items={items} initialLocation={sp.location === "footer" ? "footer" : "header"} />
    </>
  );
}
