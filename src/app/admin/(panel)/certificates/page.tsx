import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/common";
import { ContentList } from "@/components/admin/ContentList";
import { listSimple } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("certificates");

export default async function CertificatesAdminPage() {
  const { t, can } = await adminPage();
  const all = await listSimple("certificate");
  const data = { rows: all, page: 1, pages: 1, total: all.length };
  const newButton = (
    <Button asChild>
      <Link href="/admin/certificates/new">
        <Plus /> {t("certificates.new")}
      </Link>
    </Button>
  );
  return (
    <>
      <PageHeader title={t("nav.certificates")} description={t("certificates.description")} actions={newButton} />
      <ContentList
        entity="certificate"
        basePath="/admin/certificates"
        rows={data.rows}
        page={data.page}
        canPublish={can.publish}
        canDelete={can.delete}
        extraColumns={[{ header: t("form.issuer"), key: "issuer" }]}
        emptyTitle={t("certificates.empty")}
        emptyAction={newButton}
      />
    </>
  );
}
