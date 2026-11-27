import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/common";
import { ContentList } from "@/components/admin/ContentList";
import { ContentListFilters } from "@/components/admin/ListFilters";
import { ListPagination } from "@/components/admin/data-table";
import { tl } from "@/lib/i18n-utils";
import { categoryOptions, listProjects } from "@/server/admin-queries";
import { adminPage, parseListQuery } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("projects");

export default async function ProjectsAdminPage({ searchParams }: PageProps<"/admin/projects">) {
  const { t, can, locale } = await adminPage();
  const q = parseListQuery(await searchParams);
  const [data, categories] = await Promise.all([listProjects(q), categoryOptions()]);
  const newButton = (
    <Button asChild>
      <Link href="/admin/projects/new">
        <Plus /> {t("projects.new")}
      </Link>
    </Button>
  );
  return (
    <>
      <PageHeader title={t("nav.projects")} description={t("projects.description")} actions={newButton} />
      <ContentListFilters extra={[{ key: "category", label: t("projects.category"), options: categories.map((c) => ({ value: c.id, label: tl(c.name, locale) })) }]} />
      <ContentList
        entity="project"
        basePath="/admin/projects"
        rows={data.rows}
        page={data.page}
        canPublish={can.publish}
        canDelete={can.delete}
        previewType="project" showSlug extraColumns={[{ header: t("projects.category"), key: "category" }]}
        emptyTitle={t("projects.empty")}
        emptyAction={newButton}
      />
      <ListPagination page={data.page} pages={data.pages} total={data.total} />
    </>
  );
}
