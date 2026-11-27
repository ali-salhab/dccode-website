import { cn } from "@/lib/utils";
import { HighlightText } from "./HighlightText";

type Props = {
  eyebrow?: string;
  heading: string;
  description?: string;
  align?: "start" | "center";
  tone?: "light" | "dark";
  as?: "h1" | "h2";
  className?: string;
  id?: string;
};

/** Consistent section heading: gold eyebrow, display heading, supporting text. */
export function SectionHeader({ eyebrow, heading, description, align = "center", tone = "dark", as = "h2", className, id }: Props) {
  const Tag = as;
  if (!heading && !eyebrow) return null;
  return (
    <div
      data-reveal
      className={cn("max-w-3xl", align === "center" ? "mx-auto text-center" : "text-start", className)}
    >
      {eyebrow && <p className={cn("eyebrow mb-4", align === "center" && "center")}>{eyebrow}</p>}
      {heading && (
        <Tag
          id={id}
          className={cn(
            "font-display text-[clamp(1.85rem,3.6vw,3rem)] font-bold leading-tight",
            tone === "light" ? "text-white" : "text-ink",
          )}
        >
          <HighlightText text={heading} />
        </Tag>
      )}
      {description && (
        <p className={cn("mt-5 text-lg leading-relaxed", tone === "light" ? "text-white/70" : "text-text/70")}>
          {description}
        </p>
      )}
    </div>
  );
}
