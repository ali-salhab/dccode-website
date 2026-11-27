import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Link-based pagination: works without JavaScript and is crawlable. */
export function Pagination({
  page,
  pages,
  basePath,
  query,
  locale,
  labels,
}: {
  page: number;
  pages: number;
  basePath: string;
  query?: Record<string, string | undefined>;
  locale: Locale;
  labels: { previous: string; next: string; page: string };
}) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query ?? {})) if (v) params.set(k, v);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return `${basePath}${qs ? `?${qs}` : ""}`;
  };
  const Prev = locale === "ar" ? ChevronRight : ChevronLeft;
  const Next = locale === "ar" ? ChevronLeft : ChevronRight;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);

  const cell = "inline-flex size-11 items-center justify-center border text-sm font-semibold transition-colors";
  return (
    <nav aria-label={labels.page} className="mt-16 flex items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={href(page - 1)} className={cn(cell, "border-ink/15 hover:border-gold hover:text-gold")} aria-label={labels.previous}>
          <Prev className="size-4" />
        </Link>
      ) : (
        <span className={cn(cell, "border-ink/10 text-ink/25")} aria-hidden="true">
          <Prev className="size-4" />
        </span>
      )}
      {nums.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && n - nums[i - 1]! > 1 && <span className="px-1 text-ink/40">…</span>}
          <Link
            href={href(n)}
            aria-current={n === page ? "page" : undefined}
            className={cn(cell, n === page ? "border-ink bg-ink text-white" : "border-ink/15 hover:border-gold hover:text-gold")}
          >
            {n}
          </Link>
        </span>
      ))}
      {page < pages ? (
        <Link href={href(page + 1)} className={cn(cell, "border-ink/15 hover:border-gold hover:text-gold")} aria-label={labels.next}>
          <Next className="size-4" />
        </Link>
      ) : (
        <span className={cn(cell, "border-ink/10 text-ink/25")} aria-hidden="true">
          <Next className="size-4" />
        </span>
      )}
    </nav>
  );
}
