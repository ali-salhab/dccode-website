import { z } from "zod";
import { isSafeHref } from "@/lib/href";

/*
 * Structured rich text (a strict subset of the Tiptap / ProseMirror JSON model).
 * Content is stored as validated JSON, never as HTML. Unknown node types,
 * marks and attributes are rejected or stripped before anything is saved.
 */

export type LinkMark = { type: "link"; attrs: { href: string; target?: "_blank" | null } };
export type Mark = { type: "bold" } | { type: "italic" } | LinkMark;
export type TextNode = { type: "text"; text: string; marks?: Mark[] };
export type HardBreak = { type: "hardBreak" };
export type InlineNode = TextNode | HardBreak;
export type Paragraph = { type: "paragraph"; content?: InlineNode[] };
export type Heading = { type: "heading"; attrs: { level: 2 | 3 | 4 }; content?: InlineNode[] };
export type ListItem = { type: "listItem"; content: (Paragraph | BulletList | OrderedList)[] };
export type BulletList = { type: "bulletList"; content: ListItem[] };
export type OrderedList = { type: "orderedList"; attrs?: { start?: number }; content: ListItem[] };
export type Blockquote = { type: "blockquote"; content: Paragraph[] };
export type ImageNode = { type: "image"; attrs: { mediaId: string; alt?: string | null } };
export type BlockNode = Paragraph | Heading | BulletList | OrderedList | Blockquote | ImageNode;
export type RichDoc = { type: "doc"; content: BlockNode[] };

const MAX_JSON_BYTES = 300_000;

const markSchema: z.ZodType<Mark> = z.discriminatedUnion("type", [
  z.object({ type: z.literal("bold") }),
  z.object({ type: z.literal("italic") }),
  z.object({
    type: z.literal("link"),
    attrs: z.object({
      href: z.string().trim().max(500).refine(isSafeHref, "invalidUrl"),
      target: z.enum(["_blank"]).nullable().optional(),
    }),
  }),
]);

const textSchema: z.ZodType<TextNode> = z.object({
  type: z.literal("text"),
  text: z.string().min(1).max(20_000),
  marks: z.array(markSchema).max(5).optional(),
});

const hardBreakSchema: z.ZodType<HardBreak> = z.object({ type: z.literal("hardBreak") });

const inlineSchema: z.ZodType<InlineNode> = z.union([textSchema, hardBreakSchema]);

const paragraphSchema: z.ZodType<Paragraph> = z.object({
  type: z.literal("paragraph"),
  content: z.array(inlineSchema).max(500).optional(),
});

const headingSchema: z.ZodType<Heading> = z.object({
  type: z.literal("heading"),
  attrs: z.object({ level: z.union([z.literal(2), z.literal(3), z.literal(4)]) }),
  content: z.array(inlineSchema).max(100).optional(),
});

const listItemSchema: z.ZodType<ListItem> = z.lazy(() =>
  z.object({
    type: z.literal("listItem"),
    content: z.array(z.union([paragraphSchema, bulletListSchema, orderedListSchema])).min(1).max(20),
  }),
);

const bulletListSchema: z.ZodType<BulletList> = z.lazy(() =>
  z.object({ type: z.literal("bulletList"), content: z.array(listItemSchema).min(1).max(200) }),
);

const orderedListSchema: z.ZodType<OrderedList> = z.lazy(() =>
  z.object({
    type: z.literal("orderedList"),
    attrs: z.object({ start: z.number().int().min(0).max(10_000).optional() }).optional(),
    content: z.array(listItemSchema).min(1).max(200),
  }),
);

const blockquoteSchema: z.ZodType<Blockquote> = z.object({
  type: z.literal("blockquote"),
  content: z.array(paragraphSchema).min(1).max(50),
});

const imageSchema: z.ZodType<ImageNode> = z.object({
  type: z.literal("image"),
  attrs: z.object({
    mediaId: z.string().regex(/^[a-f0-9]{24}$/i),
    alt: z.string().max(300).nullable().optional(),
  }),
});

const blockSchema: z.ZodType<BlockNode> = z.union([
  paragraphSchema,
  headingSchema,
  bulletListSchema,
  orderedListSchema,
  blockquoteSchema,
  imageSchema,
]);

export const richDocSchema: z.ZodType<RichDoc> = z
  .object({
    type: z.literal("doc"),
    content: z.array(blockSchema).max(500),
  })
  .refine((doc) => JSON.stringify(doc).length <= MAX_JSON_BYTES, "tooLong");

/** A nullable rich document; empty documents are normalised to null. */
export const richDocOrNull = z
  .union([richDocSchema, z.null()])
  .optional()
  .transform((doc) => (doc && !isRichEmpty(doc) ? doc : null));

export const localizedRich = z.object({ ar: richDocOrNull, en: richDocOrNull });
export type LocalizedRichInput = z.infer<typeof localizedRich>;

export function emptyDoc(): RichDoc {
  return { type: "doc", content: [{ type: "paragraph" }] };
}

export function isRichEmpty(doc: RichDoc | null | undefined): boolean {
  if (!doc || !Array.isArray(doc.content) || doc.content.length === 0) return true;
  return doc.content.every((b) => b.type === "paragraph" && (!b.content || b.content.length === 0));
}

/** Plain text extraction, used for excerpts, meta descriptions and search. */
export function richToPlainText(doc: RichDoc | null | undefined, maxLength = Infinity): string {
  if (!doc) return "";
  const parts: string[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const n = node as { type?: string; text?: string; content?: unknown[] };
    if (n.type === "text" && typeof n.text === "string") parts.push(n.text);
    if (n.type === "hardBreak") parts.push(" ");
    if (Array.isArray(n.content)) {
      n.content.forEach(visit);
      if (n.type === "paragraph" || n.type === "heading") parts.push(" ");
    }
  };
  visit(doc);
  const text = parts.join("").replace(/\s+/g, " ").trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1).trimEnd()}…` : text;
}

/** Builds a simple document from plain paragraphs (used by the seed script). */
export function docFromParagraphs(paragraphs: string[]): RichDoc {
  return {
    type: "doc",
    content: paragraphs.map((p) =>
      p.startsWith("## ")
        ? { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: p.slice(3) }] }
        : { type: "paragraph", content: [{ type: "text", text: p }] },
    ),
  };
}
