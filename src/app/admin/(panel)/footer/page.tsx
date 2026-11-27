import Link from "next/link";
import { Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/common";
import { FooterSettingsForm } from "@/components/admin/forms/SingletonForms";
import { loadSettingsForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("footer");

export default async function FooterPage() {
  const { t } = await adminPage("navigation:manage");
  const data = await loadSettingsForm();
  const values = data.values ? { ...data.values.footer, copyright: data.values.copyright } : null;
  return (
    <>
      <PageHeader
        title={t("nav.footer")}
        description={t("footer.description")}
        actions={
          <Button variant="outline" asChild>
            <Link href="/admin/navigation?location=footer">
              <Navigation /> {t("footer.manageLinks")}
            </Link>
          </Button>
        }
      />
      <FooterSettingsForm values={values} />
    </>
  );
}
