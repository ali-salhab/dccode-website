import Link from "next/link";
import { ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { PageHeader, StatusBadge } from "@/components/admin/common";
import { PAGE_KEYS } from "@/lib/constants";
import { connectDB } from "@/lib/db/connect";
import { Page } from "@/lib/db/models";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("pages");

export default async function PagesIndex() {
  const { t, locale } = await adminPage();
  await connectDB();
  const docs = await Page.find().select("key status").lean();
  const status = new Map(docs.map((d) => [d.key, d.status]));
  const Arrow = locale === "ar" ? ChevronLeft : ChevronRight;
  return (
    <>
      <PageHeader title={t("nav.pages")} description={t("pages.description")} />
      <ul className="divide-y overflow-hidden rounded-lg border bg-card">
        {PAGE_KEYS.map((key) => (
          <li key={key}>
            <Link href={key === "about" ? "/admin/about" : `/admin/pages/${key}`} className="flex items-center gap-4 p-4 hover:bg-muted/50">
              <FileText className="size-5 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{t(`pages.keys.${key}`)}</p>
                <p className="text-sm text-muted-foreground">{t(`pages.hints.${key}`)}</p>
              </div>
              {status.get(key) ? <StatusBadge status={status.get(key)!} /> : <span className="text-xs text-muted-foreground">{t("pages.notCreated")}</span>}
              <Arrow className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
