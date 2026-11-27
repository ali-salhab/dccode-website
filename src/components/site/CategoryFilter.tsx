import { Link } from "@/i18n/navigation";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { CategoryDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Server-rendered category filter using plain links (fast, crawlable, no JS needed). */
export function CategoryFilter({
  categories,
  active,
  basePath,
  locale,
  allLabel,
  label,
}: {
  categories: CategoryDTO[];
  active?: string;
  basePath: string;
  locale: Locale;
  allLabel: string;
  label: string;
}) {
  if (categories.length === 0) return null;
  const item = (slug: string | null, text: string) => {
    const isActive = (slug ?? "") === (active ?? "");
    return (
      <li key={slug ?? "all"}>
        <Link
          href={slug ? `${basePath}?category=${slug}` : basePath}
          scroll={false}
          aria-current={isActive ? "true" : undefined}
          className={cn(
            "inline-flex min-h-10 items-center border px-5 text-sm font-semibold transition-colors",
            isActive ? "border-ink bg-ink text-white" : "border-ink/15 text-ink/75 hover:border-gold hover:text-ink",
          )}
        >
          {text}
        </Link>
      </li>
    );
  };
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap items-center justify-center gap-2">
        {item(null, allLabel)}
        {categories.map((c) => item(c.slug, tl(c.name, locale)))}
      </ul>
    </nav>
  );
}
