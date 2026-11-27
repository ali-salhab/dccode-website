"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Fragment } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const SEGMENT_KEYS: Record<string, string> = {
  sections: "sections",
  hero: "hero",
  about: "about",
  "vision-mission": "visionMission",
  services: "services",
  projects: "projects",
  categories: "categories",
  works: "works",
  statistics: "statistics",
  clients: "clients",
  certificates: "certificates",
  management: "management",
  pages: "pages",
  media: "media",
  messages: "messages",
  navigation: "navigation",
  footer: "footer",
  seo: "seo",
  settings: "settings",
  users: "users",
  activity: "activity",
  account: "account",
};

export function AdminBreadcrumbs() {
  const t = useTranslations("admin");
  const pathname = usePathname();
  const parts = pathname.split("/").filter(Boolean).slice(1); // drop "admin"
  const crumbs = parts.map((seg, i) => {
    const href = `/admin/${parts.slice(0, i + 1).join("/")}`;
    let label: string;
    if (SEGMENT_KEYS[seg]) label = t(`nav.${SEGMENT_KEYS[seg]}`);
    else if (seg === "new") label = t("common.new");
    else if (parts[i - 1] === "sections" && t.has(`sections.keys.${seg}`)) label = t(`sections.keys.${seg}`);
    else if (parts[i - 1] === "pages" && t.has(`pages.keys.${seg}`)) label = t(`pages.keys.${seg}`);
    else label = t("common.edit");
    return { href, label };
  });

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        <BreadcrumbItem>
          {crumbs.length ? (
            <BreadcrumbLink asChild>
              <Link href="/admin">{t("nav.dashboard")}</Link>
            </BreadcrumbLink>
          ) : (
            <BreadcrumbPage>{t("nav.dashboard")}</BreadcrumbPage>
          )}
        </BreadcrumbItem>
        {crumbs.map((c, i) => (
          <Fragment key={c.href}>
            <BreadcrumbSeparator className="rtl:rotate-180" />
            <BreadcrumbItem className="min-w-0">
              {i === crumbs.length - 1 ? (
                <BreadcrumbPage className="truncate">{c.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink asChild>
                  <Link href={c.href}>{c.label}</Link>
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
