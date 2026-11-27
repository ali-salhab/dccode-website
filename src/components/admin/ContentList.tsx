"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Archive, ExternalLink, Eye, EyeOff, MoreHorizontal, Pencil, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PAGE_SIZE, type Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { deleteEntity, reorderEntities, setEntityStatus } from "@/server/actions/entities";
import type { ContentRow } from "@/server/admin-queries";
import { ConfirmDialog, StatusBadge, Thumb, useFormatDate, useRunAction } from "./common";
import { DataTable, columnHelper } from "./data-table";

type Options = {
  entity: string;
  basePath: string;
  rows: ContentRow[];
  page?: number;
  canPublish: boolean;
  canDelete: boolean;
  previewType?: "service" | "project";
  showThumb?: boolean;
  showSlug?: boolean;
  showFeatured?: boolean;
  /** Extra text columns; values come from `row.extra[key]` (computed on the server). */
  extraColumns?: { header: string; key: string }[];
  emptyTitle: string;
  emptyAction?: React.ReactNode;
};

/** Generic management table for content collections (edit, publish, archive, delete, reorder). */
export function ContentList(opts: Options) {
  const t = useTranslations("admin");
  const locale = useLocale() as Locale;
  const fmt = useFormatDate();
  const { run, pending } = useRunAction();
  const offset = ((opts.page ?? 1) - 1) * PAGE_SIZE;
  const ids = opts.rows.map((r) => r.id);

  const move = (index: number, delta: number) => {
    const next = [...ids];
    const [x] = next.splice(index, 1);
    next.splice(index + delta, 0, x!);
    return run(() => reorderEntities(opts.entity, next, offset), { success: t("common.orderSaved") });
  };

  const h = columnHelper<ContentRow>();
  const columns = [
    h.display({
      id: "title",
      header: () => t("common.title"),
      cell: ({ row }) => {
        const r = row.original;
        return (
          <div className="flex min-w-56 items-center gap-3">
            {opts.showThumb !== false && <Thumb src={r.thumb} />}
            <div className="min-w-0">
              <Link href={`${opts.basePath}/${r.id}`} className="block truncate font-semibold hover:underline">
                {tl(r.title, locale) || t("common.untitled")}
              </Link>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                {opts.showSlug && r.slug && <span dir="ltr">/{r.slug}</span>}
                {r.featured && opts.showFeatured !== false && (
                  <Badge variant="outline" className="gap-1 border-amber-500/40 text-amber-700 dark:text-amber-300">
                    <Star className="size-3" /> {t("common.featured")}
                  </Badge>
                )}
                {r.isSample && <Badge variant="outline">{t("common.sample")}</Badge>}
                {!r.title.en && <Badge variant="outline" className="text-muted-foreground">{t("common.missingEnglish")}</Badge>}
              </div>
            </div>
          </div>
        );
      },
    }),
    ...(opts.extraColumns ?? []).map((c) =>
      h.display({
        id: `extra-${c.key}`,
        header: () => c.header,
        cell: ({ row }) => <span className="whitespace-nowrap text-sm">{String(row.original.extra?.[c.key] ?? "—") || "—"}</span>,
      }),
    ),
    h.display({ id: "status", header: () => t("common.status"), cell: ({ row }) => <StatusBadge status={row.original.status} /> }),
    h.display({
      id: "updated",
      header: () => t("common.updated"),
      cell: ({ row }) => <span className="whitespace-nowrap text-sm text-muted-foreground">{fmt(row.original.updatedAt)}</span>,
    }),
    h.display({
      id: "actions",
      header: () => <span className="sr-only">{t("common.actions")}</span>,
      cell: ({ row }) => {
        const r = row.original;
        const index = ids.indexOf(r.id);
        return (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon-sm" disabled={pending || index === 0} onClick={() => move(index, -1)} aria-label={t("common.moveUp")}>
              <ArrowUp />
            </Button>
            <Button variant="ghost" size="icon-sm" disabled={pending || index === ids.length - 1} onClick={() => move(index, 1)} aria-label={t("common.moveDown")}>
              <ArrowDown />
            </Button>
            <Button variant="ghost" size="icon-sm" asChild aria-label={t("common.edit")}>
              <Link href={`${opts.basePath}/${r.id}`}>
                <Pencil />
              </Link>
            </Button>
            <DropdownMenu dir={locale === "ar" ? "rtl" : "ltr"}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t("common.more")}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {opts.previewType && (
                  <DropdownMenuItem asChild>
                    <a href={`/api/preview?type=${opts.previewType}&id=${r.id}&locale=${locale}`} target="_blank" rel="noopener noreferrer">
                      <ExternalLink /> {t("form.preview")}
                    </a>
                  </DropdownMenuItem>
                )}
                {opts.canPublish && r.status !== "published" && (
                  <DropdownMenuItem onSelect={() => run(() => setEntityStatus(opts.entity, r.id, "published"), { success: t("common.published") })}>
                    <Eye /> {t("common.publish")}
                  </DropdownMenuItem>
                )}
                {opts.canPublish && r.status === "published" && (
                  <DropdownMenuItem onSelect={() => run(() => setEntityStatus(opts.entity, r.id, "draft"), { success: t("common.unpublished") })}>
                    <EyeOff /> {t("common.unpublish")}
                  </DropdownMenuItem>
                )}
                {opts.canPublish && r.status !== "archived" && (
                  <DropdownMenuItem onSelect={() => run(() => setEntityStatus(opts.entity, r.id, "archived"), { success: t("common.archived") })}>
                    <Archive /> {t("common.archive")}
                  </DropdownMenuItem>
                )}
                {opts.canDelete && (
                  <>
                    <DropdownMenuSeparator />
                    <ConfirmDialog
                      destructive
                      title={t("common.deleteTitle")}
                      description={t("common.deleteText", { name: tl(r.title, locale) })}
                      confirmLabel={t("common.delete")}
                      onConfirm={() => run(() => deleteEntity(opts.entity, r.id), { success: t("common.deleted") })}
                      trigger={
                        <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()}>
                          <Trash2 /> {t("common.delete")}
                        </DropdownMenuItem>
                      }
                    />
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    }),
  ];

  return (
    <DataTable
      columns={columns}
      data={opts.rows}
      emptyTitle={opts.emptyTitle}
      emptyAction={opts.emptyAction}
      rowClassName={(r) => (r.status === "archived" ? "opacity-60" : undefined)}
    />
  );
}
