import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/common";
import { ContentList } from "@/components/admin/ContentList";
import { listCategories } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("categories");

export default async function CategoriesAdminPage() {
  const { t, can } = await adminPage();
  const all = await listCategories();
  const data = { rows: all.map((r) => ({ ...r, extra: { count: r.count } })), page: 1, pages: 1, total: all.length };
  const newButton = (
    <Button asChild>
      <Link href="/admin/categories/new">
        <Plus /> {t("categories.new")}
      </Link>
    </Button>
  );
  return (
    <>
      <PageHeader title={t("nav.categories")} description={t("categories.description")} actions={newButton} />
      <ContentList
        entity="category"
        basePath="/admin/categories"
        rows={data.rows}
        page={data.page}
        canPublish={can.publish}
        canDelete={can.delete}
        showThumb={false} showSlug extraColumns={[{ header: t("categories.projects"), key: "count" }]}
        emptyTitle={t("categories.empty")}
        emptyAction={newButton}
      />
    </>
  );
}
