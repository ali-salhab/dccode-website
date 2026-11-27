import { Fragment, type ReactNode } from "react";
import type { Locale } from "@/lib/constants";
import type { BlockNode, InlineNode, ListItem, RichDoc } from "@/lib/richtext/schema";
import { isSafeHref, isExternalHref } from "@/lib/href";
import type { MediaDTO, RichContentDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MediaImage } from "./MediaImage";

/**
 * Renders validated rich-text JSON to React elements. There is no HTML
 * injection path: only whitelisted nodes are rendered, links are re-checked.
 */
function renderInline(nodes: InlineNode[] | undefined): ReactNode {
  if (!nodes) return null;
  return nodes.map((node, i) => {
    if (node.type === "hardBreak") return <br key={i} />;
    let el: ReactNode = node.text;
    for (const mark of node.marks ?? []) {
      if (mark.type === "bold") el = <strong>{el}</strong>;
      else if (mark.type === "italic") el = <em>{el}</em>;
      else if (mark.type === "link" && isSafeHref(mark.attrs.href)) {
        const external = isExternalHref(mark.attrs.href);
        el = (
          <a
            href={mark.attrs.href}
            {...(external || mark.attrs.target === "_blank" ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}
          >
            {el}
          </a>
        );
      }
    }
    return <Fragment key={i}>{el}</Fragment>;
  });
}

function renderListItems(items: ListItem[], media: Record<string, MediaDTO>, locale: Locale): ReactNode {
  return items.map((li, i) => <li key={i}>{li.content.map((b, j) => renderBlock(b, j, media, locale, true))}</li>);
}

function renderBlock(block: BlockNode, key: number, media: Record<string, MediaDTO>, locale: Locale, inList = false): ReactNode {
  switch (block.type) {
    case "paragraph":
      if (!block.content?.length) return inList ? null : <p key={key} aria-hidden="true" />;
      return inList ? <Fragment key={key}>{renderInline(block.content)}</Fragment> : <p key={key}>{renderInline(block.content)}</p>;
    case "heading": {
      const Tag = (`h${block.attrs.level}` as "h2" | "h3" | "h4");
      return <Tag key={key}>{renderInline(block.content)}</Tag>;
    }
    case "bulletList":
      return <ul key={key}>{renderListItems(block.content, media, locale)}</ul>;
    case "orderedList":
      return (
        <ol key={key} start={block.attrs?.start}>
          {renderListItems(block.content, media, locale)}
        </ol>
      );
    case "blockquote":
      return <blockquote key={key}>{block.content.map((p, i) => renderBlock(p, i, media, locale))}</blockquote>;
    case "image": {
      const m = media[block.attrs.mediaId];
      if (!m) return null;
      return (
        <figure key={key} className="corners overflow-hidden">
          <MediaImage media={m} locale={locale} alt={block.attrs.alt ?? undefined} sizes="(min-width: 1024px) 800px, 100vw" />
        </figure>
      );
    }
    default:
      return null;
  }
}

export function RichText({
  content,
  locale,
  className,
  tone = "dark",
}: {
  content: RichContentDTO;
  locale: Locale;
  className?: string;
  tone?: "dark" | "light";
}) {
  const doc: RichDoc | null = content.doc[locale] ?? content.doc[locale === "ar" ? "en" : "ar"];
  if (!doc?.content?.length) return null;
  return (
    <div className={cn("prose-site", tone === "light" && "prose-dark", className)}>
      {doc.content.map((block, i) => renderBlock(block, i, content.media, locale))}
    </div>
  );
}

export function hasRichContent(content: RichContentDTO | null | undefined): boolean {
  return Boolean(content && (content.doc.ar?.content?.length || content.doc.en?.content?.length));
}
