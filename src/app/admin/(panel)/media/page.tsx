import { PageHeader } from "@/components/admin/common";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { can } from "@/lib/auth/permissions";
import { MEDIA_FOLDERS } from "@/lib/constants";
import { listMedia } from "@/server/actions/media";
import { adminPage, parseListQuery } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("media");

export default async function MediaPage({ searchParams }: PageProps<"/admin/media">) {
  const { t, user } = await adminPage("media:upload");
  const q = parseListQuery(await searchParams);
  const folder = (MEDIA_FOLDERS as readonly string[]).includes(q.folder) ? q.folder : "";
  const res = await listMedia({ q: q.q, folder, page: q.page, pageSize: 30 });
  const data = res.ok ? res.data : { items: [], total: 0, pages: 1, page: 1 };
  return (
    <>
      <PageHeader title={t("nav.media")} description={t("media.description")} />
      <MediaLibrary
        items={data.items}
        page={data.page}
        pages={data.pages}
        total={data.total}
        canUpload={can(user.role, "media:upload")}
        canEdit={can(user.role, "media:edit")}
        canDelete={can(user.role, "media:delete")}
      />
    </>
  );
}
