import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/common";
import { MessageDetail } from "@/components/admin/MessageDetail";
import { loadMessage } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("messages");

export default async function MessagePage({ params }: PageProps<"/admin/messages/[id]">) {
  const { id } = await params;
  const { t } = await adminPage("messages:manage");
  const message = await loadMessage(id);
  if (!message) notFound();
  return (
    <>
      <PageHeader title={message.subject || message.serviceName || t("messages.noSubject")} description={message.name} />
      <MessageDetail message={message} />
    </>
  );
}
