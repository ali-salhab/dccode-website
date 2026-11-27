import type { SectionTheme } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function SectionShell({
  theme,
  id,
  labelledBy,
  className,
  alt,
  children,
}: {
  theme: SectionTheme;
  id?: string;
  labelledBy?: string;
  className?: string;
  alt?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(theme === "dark" ? "surface-dark" : cn("surface-light", alt && "alt"), "section-pad overflow-hidden", className)}
    >
      <div className="container-site">{children}</div>
    </section>
  );
}
