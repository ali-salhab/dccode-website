"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { createColumnHelper, tableFeatures, useTable, type ColumnDef, type RowData } from "@tanstack/react-table";
import { ChevronLeft, ChevronRight, Loader2, Search, X } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { EmptyState } from "./common";

export const tableFeaturesBase = tableFeatures({});
export type TableFeatures = typeof tableFeaturesBase;

export function columnHelper<T extends RowData>() {
  return createColumnHelper<TableFeatures, T>();
}

/**
 * Thin TanStack Table v9 wrapper. Sorting, search and pagination happen on
 * the server (via URL parameters) so large collections stay fast.
 */
export function DataTable<T extends RowData & { id: string }>({
  columns,
  data,
  emptyTitle,
  emptyDescription,
  emptyAction,
  rowClassName,
}: {
  columns: ColumnDef<TableFeatures, T, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  data: T[];
  emptyTitle: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  rowClassName?: (row: T) => string | undefined;
}) {
  const table = useTable({ features: tableFeaturesBase, columns, data, getRowId: (row: T) => row.id });
  if (data.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="bg-muted/40 hover:bg-muted/40">
                {group.headers.map((header) => (
                  <TableHead key={header.id} className="whitespace-nowrap text-start">
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} className={rowClassName?.(row.original)}>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id} className="align-middle">
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function useQueryUpdater() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!("page" in patch)) next.delete("page");
    const qs = next.toString();
    startTransition(() => router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false }));
  };
  return { update, params, pending };
}

export type FilterDef = { key: string; label: string; options: { value: string; label: string }[] };

/** Search box + select filters bound to the URL (shareable, back-button friendly). */
export function ListToolbar({ filters = [], placeholder }: { filters?: FilterDef[]; placeholder?: string }) {
  const t = useTranslations("admin.common");
  const { update, params, pending } = useQueryUpdater();
  const [q, setQ] = useState(params.get("q") ?? "");

  useEffect(() => {
    const current = params.get("q") ?? "";
    if (q === current) return;
    const id = setTimeout(() => update({ q: q || null }), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1 sm:max-w-sm">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder ?? t("search")}
          className="ps-9"
          aria-label={t("search")}
          maxLength={100}
        />
        {q && (
          <button
            type="button"
            onClick={() => setQ("")}
            className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            aria-label={t("clear")}
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      {filters.map((f) => (
        <Select key={f.key} value={params.get(f.key) || "__all"} onValueChange={(v) => update({ [f.key]: v === "__all" ? null : v })}>
          <SelectTrigger className="w-full sm:w-48" aria-label={f.label}>
            <SelectValue placeholder={f.label} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">
              {f.label}: {t("all")}
            </SelectItem>
            {f.options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
      {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
    </div>
  );
}

export function ListPagination({ page, pages, total }: { page: number; pages: number; total: number }) {
  const t = useTranslations("admin.common");
  const { update, pending } = useQueryUpdater();
  if (total === 0) return null;
  return (
    <div className="mt-4 flex items-center justify-between gap-4 text-sm text-muted-foreground">
      <span>{t("totalItems", { count: total })}</span>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" disabled={page <= 1 || pending} onClick={() => update({ page: String(page - 1) })} aria-label={t("previous")}>
            <ChevronRight className="ltr:hidden" />
            <ChevronLeft className="rtl:hidden" />
          </Button>
          <span className={cn("tabular-nums")}>{t("pageOf", { page, pages })}</span>
          <Button variant="outline" size="icon" disabled={page >= pages || pending} onClick={() => update({ page: String(page + 1) })} aria-label={t("next")}>
            <ChevronLeft className="ltr:hidden" />
            <ChevronRight className="rtl:hidden" />
          </Button>
        </div>
      )}
    </div>
  );
}
