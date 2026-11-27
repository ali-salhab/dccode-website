"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { AdminUserDTO } from "@/lib/types";
import { deleteUser } from "@/server/actions/users";
import { ConfirmDialog, useFormatDate, useRunAction } from "./common";
import { DataTable, columnHelper } from "./data-table";

export function UsersTable({ users, currentId }: { users: AdminUserDTO[]; currentId: string }) {
  const t = useTranslations("admin.users");
  const tc = useTranslations("admin.common");
  const fmt = useFormatDate();
  const { run } = useRunAction();
  const h = columnHelper<AdminUserDTO>();
  const columns = [
    h.display({
      id: "user",
      header: () => t("name"),
      cell: ({ row }) => (
        <div className="min-w-48">
          <Link href={`/admin/users/${row.original.id}`} className="font-semibold hover:underline">
            {row.original.name}
          </Link>
          {row.original.id === currentId && <Badge variant="outline" className="ms-2">{t("you")}</Badge>}
          <p className="text-xs text-muted-foreground" dir="ltr" style={{ textAlign: "start" }}>
            {row.original.email}
          </p>
        </div>
      ),
    }),
    h.display({ id: "role", header: () => t("role"), cell: ({ row }) => <Badge variant="secondary">{t(`roleNames.${row.original.role}`)}</Badge> }),
    h.display({
      id: "active",
      header: () => t("active"),
      cell: ({ row }) => (row.original.active ? <Badge variant="outline">{t("activeYes")}</Badge> : <Badge variant="destructive">{t("activeNo")}</Badge>),
    }),
    h.display({ id: "last", header: () => t("lastLogin"), cell: ({ row }) => <span className="text-sm text-muted-foreground">{fmt(row.original.lastLoginAt, true)}</span> }),
    h.display({
      id: "actions",
      header: () => <span className="sr-only">{tc("actions")}</span>,
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon-sm" asChild aria-label={tc("edit")}>
            <Link href={`/admin/users/${row.original.id}`}>
              <Pencil />
            </Link>
          </Button>
          {row.original.id !== currentId && (
            <ConfirmDialog
              destructive
              title={t("deleteTitle")}
              description={t("deleteText", { name: row.original.name })}
              confirmLabel={tc("delete")}
              onConfirm={() => run(() => deleteUser(row.original.id), { success: tc("deleted") })}
              trigger={
                <Button variant="ghost" size="icon-sm" aria-label={tc("delete")}>
                  <Trash2 className="text-destructive" />
                </Button>
              }
            />
          )}
        </div>
      ),
    }),
  ];
  return <DataTable columns={columns} data={users} emptyTitle={t("empty")} />;
}
