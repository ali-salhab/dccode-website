import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/common";
import { ContentList } from "@/components/admin/ContentList";
import { ContentListFilters } from "@/components/admin/ListFilters";
import { ListPagination } from "@/components/admin/data-table";
import { listServices } from "@/server/admin-queries";
import { adminPage, parseListQuery } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("services");

export default async function ServicesAdminPage({ searchParams }: PageProps<"/admin/services">) {
  const { t, can } = await adminPage();
  const q = parseListQuery(await searchParams);
  const data = await listServices(q);
  const newButton = (
    <Button asChild>
      <Link href="/admin/services/new">
        <Plus /> {t("services.new")}
      </Link>
    </Button>
  );
  return (
    <>
      <PageHeader title={t("nav.services")} description={t("services.description")} actions={newButton} />
      <ContentListFilters />
      <ContentList
        entity="service"
        basePath="/admin/services"
        rows={data.rows}
        page={data.page}
        canPublish={can.publish}
        canDelete={can.delete}
        previewType="service"
        showSlug
        emptyTitle={t("services.empty")}
        emptyAction={newButton}
      />
      <ListPagination page={data.page} pages={data.pages} total={data.total} />
    </>
  );
}
