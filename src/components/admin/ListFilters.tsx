"use client";

import { useTranslations } from "next-intl";
import { ListToolbar, type FilterDef } from "./data-table";

/** Search + status filter (+ optional extra filters) for content lists. */
export function ContentListFilters({ extra = [] }: { extra?: FilterDef[] }) {
  const t = useTranslations("admin");
  return (
    <ListToolbar
      filters={[
        {
          key: "status",
          label: t("common.status"),
          options: (["published", "draft", "archived"] as const).map((s) => ({ value: s, label: t(`status.${s}`) })),
        },
        ...extra,
      ]}
    />
  );
}
