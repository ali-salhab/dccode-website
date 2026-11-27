"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Archive, Mail, MailOpen, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { MESSAGE_STATUSES } from "@/lib/constants";
import type { ContactMessageDTO } from "@/lib/types";
import { bulkMessages, purgeMessagesNow } from "@/server/actions/messages";
import { cn } from "@/lib/utils";
import { ConfirmDialog, StatusBadge, useFormatDate, useRunAction } from "./common";
import { DataTable, ListToolbar, columnHelper } from "./data-table";

export function MessagesTable({ rows, retentionDays }: { rows: ContactMessageDTO[]; retentionDays: number }) {
  const t = useTranslations("admin.messages");
  const tc = useTranslations("admin.common");
  const ts = useTranslations("admin.status");
  const fmt = useFormatDate();
  const { run, pending } = useRunAction();
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const bulk = (action: "read" | "unread" | "archive" | "delete") =>
    run(() => bulkMessages(selected, action), { success: tc("saved") }).then((r) => r.ok && setSelected([]));

  const h = columnHelper<ContactMessageDTO>();
  const columns = [
    h.display({
      id: "select",
      header: () => (
        <Checkbox
          checked={selected.length > 0 && selected.length === rows.length}
          onCheckedChange={(v) => setSelected(v ? rows.map((r) => r.id) : [])}
          aria-label={t("selectAll")}
        />
      ),
      cell: ({ row }) => <Checkbox checked={selected.includes(row.original.id)} onCheckedChange={() => toggle(row.original.id)} aria-label={t("select")} />,
    }),
    h.display({
      id: "from",
      header: () => t("from"),
      cell: ({ row }) => {
        const m = row.original;
        return (
          <Link href={`/admin/messages/${m.id}`} className={cn("block min-w-48", m.status === "NEW" && "font-bold")}>
            <span className="block truncate">{m.name}</span>
            <span className="block truncate text-xs text-muted-foreground" dir="ltr">
              {m.email || m.phone}
            </span>
          </Link>
        );
      },
    }),
    h.display({
      id: "subject",
      header: () => t("subject"),
      cell: ({ row }) => (
        <Link href={`/admin/messages/${row.original.id}`} className="block max-w-md">
          <span className="block truncate font-medium">{row.original.subject || row.original.serviceName || t("noSubject")}</span>
          <span className="block truncate text-xs text-muted-foreground">{row.original.message}</span>
        </Link>
      ),
    }),
    h.display({ id: "status", header: () => tc("status"), cell: ({ row }) => <StatusBadge status={row.original.status} /> }),
    h.display({
      id: "date",
      header: () => t("received"),
      cell: ({ row }) => <span className="whitespace-nowrap text-sm text-muted-foreground">{fmt(row.original.createdAt, true)}</span>,
    }),
  ];

  return (
    <div className="space-y-3">
      <ListToolbar filters={[{ key: "status", label: tc("status"), options: MESSAGE_STATUSES.map((s) => ({ value: s, label: ts(s) })) }]} />
      <div className="flex flex-wrap items-center gap-2">
        {selected.length > 0 && (
          <>
            <span className="text-sm text-muted-foreground">{t("selected", { count: selected.length })}</span>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk("read")}>
              <MailOpen /> {t("markRead")}
            </Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk("unread")}>
              <Mail /> {t("markUnread")}
            </Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk("archive")}>
              <Archive /> {t("archive")}
            </Button>
            <ConfirmDialog
              destructive
              title={t("deleteTitle")}
              description={t("deleteText", { count: selected.length })}
              onConfirm={() => bulk("delete")}
              trigger={
                <Button size="sm" variant="destructive" disabled={pending}>
                  <Trash2 /> {tc("delete")}
                </Button>
              }
            />
          </>
        )}
        <span className="ms-auto" />
        {retentionDays > 0 && (
          <ConfirmDialog
            title={t("purgeTitle")}
            description={t("purgeText", { days: retentionDays })}
            onConfirm={() => run(() => purgeMessagesNow(), { success: t("purged") })}
            trigger={
              <Button size="sm" variant="ghost">
                {t("purge")}
              </Button>
            }
          />
        )}
      </div>
      <DataTable columns={columns} data={rows} emptyTitle={t("empty")} rowClassName={(r) => (r.status === "NEW" ? "bg-sky-500/5" : undefined)} />
    </div>
  );
}
