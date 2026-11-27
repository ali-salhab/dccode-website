"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { useFormatDate } from "./common";
import { DataTable, ListToolbar, columnHelper } from "./data-table";

type Row = { id: string; actorEmail: string; actorRole: string; action: string; entityType: string; entityId: string; summary: string; createdAt: string };

const ACTIONS = ["login", "login_failed", "logout", "create", "update", "delete", "archive", "publish", "unpublish", "reorder", "upload", "replace", "password_change", "settings_update", "purge"];

export function ActivityTable({ rows }: { rows: Row[] }) {
  const t = useTranslations("admin.activity");
  const fmt = useFormatDate();
  const h = columnHelper<Row>();
  const columns = [
    h.display({ id: "when", header: () => t("when"), cell: ({ row }) => <span className="whitespace-nowrap text-sm">{fmt(row.original.createdAt, true)}</span> }),
    h.display({
      id: "who",
      header: () => t("who"),
      cell: ({ row }) => (
        <span className="text-sm" dir="ltr">
          {row.original.actorEmail || "—"}
        </span>
      ),
    }),
    h.display({
      id: "action",
      header: () => t("action"),
      cell: ({ row }) => (
        <Badge variant={row.original.action === "login_failed" || row.original.action === "delete" ? "destructive" : "secondary"}>
          {t.has(`actions.${row.original.action}`) ? t(`actions.${row.original.action}`) : row.original.action}
        </Badge>
      ),
    }),
    h.display({
      id: "entity",
      header: () => t("entity"),
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{t.has(`entities.${row.original.entityType}`) ? t(`entities.${row.original.entityType}`) : row.original.entityType}</span>,
    }),
    h.display({ id: "summary", header: () => t("details"), cell: ({ row }) => <span className="block max-w-sm truncate text-sm">{row.original.summary}</span> }),
  ];
  return (
    <>
      <ListToolbar filters={[{ key: "action", label: t("action"), options: ACTIONS.map((a) => ({ value: a, label: t(`actions.${a}`) })) }]} />
      <DataTable columns={columns} data={rows} emptyTitle={t("empty")} />
    </>
  );
}
