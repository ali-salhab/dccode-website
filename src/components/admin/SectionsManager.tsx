"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, GripVertical, Pencil, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { ContentStatus, Locale, SectionKey } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { reorderSections, setSectionVisibility } from "@/server/actions/singletons";
import { StatusBadge, useRunAction } from "./common";

type Row = { key: SectionKey; visible: boolean; status: ContentStatus; heading: { ar: string; en: string }; exists: boolean; autoHide: boolean };

/** Reorder homepage sections, toggle visibility and open each section editor. */
export function SectionsManager({ rows, canPublish }: { rows: Row[]; canPublish: boolean }) {
  const t = useTranslations("admin.sections");
  const locale = useLocale() as Locale;
  const { run, pending } = useRunAction();
  const [order, setOrder] = useState(rows.map((r) => r.key));
  const [dragging, setDragging] = useState<number | null>(null);
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const dirty = order.join() !== rows.map((r) => r.key).join();

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x!);
    setOrder(next);
  };

  return (
    <div className="space-y-4">
      <ol className="divide-y overflow-hidden rounded-lg border bg-card">
        {order.map((key, i) => {
          const r = byKey.get(key)!;
          return (
            <li
              key={key}
              draggable={canPublish}
              onDragStart={() => setDragging(i)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragging !== null && dragging !== i) {
                  move(dragging, i);
                  setDragging(i);
                }
              }}
              onDragEnd={() => setDragging(null)}
              className="flex flex-wrap items-center gap-3 p-4 data-[drag=true]:opacity-50"
              data-drag={dragging === i}
            >
              <GripVertical className="size-4 cursor-grab text-muted-foreground" aria-hidden="true" />
              <span className="w-6 text-sm tabular-nums text-muted-foreground">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{t(`keys.${key}`)}</p>
                <p className="truncate text-sm text-muted-foreground">{tl(r.heading, locale) || t(`help.${key}`)}</p>
              </div>
              <div className="flex items-center gap-2">
                {!r.exists && <Badge variant="outline">{t("defaultContent")}</Badge>}
                {r.autoHide && <Badge variant="outline" className="hidden md:inline-flex">{t("autoHideShort")}</Badge>}
                <StatusBadge status={r.status} />
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={r.visible}
                    disabled={!canPublish || pending}
                    onCheckedChange={(v) => run(() => setSectionVisibility(key, v), { success: v ? t("shown") : t("hidden") })}
                    aria-label={t("visible")}
                  />
                  <span className="hidden sm:inline">{r.visible ? t("shown") : t("hidden")}</span>
                </label>
                <Button variant="ghost" size="icon-sm" disabled={!canPublish || i === 0} onClick={() => move(i, i - 1)} aria-label={t("moveUp")}>
                  <ArrowUp />
                </Button>
                <Button variant="ghost" size="icon-sm" disabled={!canPublish || i === order.length - 1} onClick={() => move(i, i + 1)} aria-label={t("moveDown")}>
                  <ArrowDown />
                </Button>
                {key !== "hero" ? (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/admin/sections/${key}`}>
                      <Pencil /> {t("edit")}
                    </Link>
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/admin/hero">
                      <Pencil /> {t("edit")}
                    </Link>
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {canPublish && (
        <div className="flex items-center gap-3">
          <Button disabled={!dirty || pending} onClick={() => run(() => reorderSections(order), { success: t("orderSaved") })}>
            <Save /> {t("saveOrder")}
          </Button>
          {dirty && <span className="text-sm text-amber-600">{t("orderUnsaved")}</span>}
        </div>
      )}
    </div>
  );
}
