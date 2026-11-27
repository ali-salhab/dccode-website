import { Fragment } from "react";

/**
 * Renders headings where editors wrap words in *asterisks* to highlight them
 * in the brand gold, e.g. "مشاريع *نفخر بها*". Output is plain React text.
 */
export function HighlightText({ text, className = "text-gold-gradient" }: { text: string; className?: string }) {
  if (!text.includes("*")) return <>{text}</>;
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
          <span key={i} className={className}>
            {part.slice(1, -1)}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

export function stripHighlight(text: string): string {
  return text.replace(/\*([^*]+)\*/g, "$1");
}
