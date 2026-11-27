import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/common";
import { ContentList } from "@/components/admin/ContentList";
import { listSimple } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("clients");

export default async function ClientsAdminPage() {
  const { t, can } = await adminPage();
  const all = await listSimple("client");
  const data = { rows: all, page: 1, pages: 1, total: all.length };
  const newButton = (
    <Button asChild>
      <Link href="/admin/clients/new">
        <Plus /> {t("clients.new")}
      </Link>
    </Button>
  );
  return (
    <>
      <PageHeader title={t("nav.clients")} description={t("clients.description")} actions={newButton} />
      <ContentList
        entity="client"
        basePath="/admin/clients"
        rows={data.rows}
        page={data.page}
        canPublish={can.publish}
        canDelete={can.delete}
        extraColumns={[{ header: t("form.website"), key: "url" }]}
        emptyTitle={t("clients.empty")}
        emptyAction={newButton}
      />
    </>
  );
}
