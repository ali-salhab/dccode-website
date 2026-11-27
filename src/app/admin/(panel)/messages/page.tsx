import { PageHeader } from "@/components/admin/common";
import { MessagesTable } from "@/components/admin/MessagesTable";
import { ListPagination } from "@/components/admin/data-table";
import { getSettings } from "@/lib/content/queries";
import { listMessages } from "@/server/admin-queries";
import { adminPage, parseListQuery } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("messages");

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  const { t } = await adminPage("messages:manage");
  const q = parseListQuery(await searchParams);
  const [data, settings] = await Promise.all([listMessages(q), getSettings()]);
  return (
    <>
      <PageHeader title={t("nav.messages")} description={t("messages.description", { days: settings.contact.retentionDays })} />
      <MessagesTable rows={data.rows} retentionDays={settings.contact.retentionDays} />
      <ListPagination page={data.page} pages={data.pages} total={data.total} />
    </>
  );
}
