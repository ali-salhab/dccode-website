import Link from "next/link";
import { ExternalLink, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/common";
import { SeoSettingsForm } from "@/components/admin/forms/SingletonForms";
import { PAGE_KEYS } from "@/lib/constants";
import { loadSettingsForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("seo");

export default async function SeoPage() {
  const { t, siteName } = await adminPage("seo:manage");
  const data = await loadSettingsForm();
  return (
    <div className="space-y-10">
      <section>
        <PageHeader
          title={t("nav.seo")}
          description={t("seo.pageDescription")}
          actions={
            <>
              <Button variant="outline" asChild>
                <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer">
                  <ExternalLink /> sitemap.xml
                </a>
              </Button>
              <Button variant="outline" asChild>
                <a href="/robots.txt" target="_blank" rel="noopener noreferrer">
                  <ExternalLink /> robots.txt
                </a>
              </Button>
            </>
          }
        />
        <SeoSettingsForm values={data.values?.seo ?? null} previews={data.previews} siteName={siteName} />
      </section>
      <section>
        <h2 className="mb-2 font-heading text-lg font-bold">{t("seo.perPage")}</h2>
        <p className="mb-4 text-sm text-muted-foreground">{t("seo.perPageHint")}</p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {PAGE_KEYS.map((key) => (
            <li key={key}>
              <Link href={key === "about" ? "/admin/about" : `/admin/pages/${key}`} className="flex items-center gap-3 rounded-lg border bg-card p-3 hover:bg-muted/50">
                <FileText className="size-4 text-muted-foreground" />
                {t(`pages.keys.${key}`)}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">{t("seo.itemsHint")}</p>
      </section>
    </div>
  );
}
