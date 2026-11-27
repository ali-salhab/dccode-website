"use client";

import { useFormatDate } from "./common";

export function FormattedDate({ iso, withTime, className }: { iso: string | null; withTime?: boolean; className?: string }) {
  const fmt = useFormatDate();
  return (
    <time dateTime={iso ?? undefined} className={className} suppressHydrationWarning>
      {fmt(iso, withTime)}
    </time>
  );
}
