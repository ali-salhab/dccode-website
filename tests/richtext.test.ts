import { describe, expect, it } from "vitest";
import { docFromParagraphs, isRichEmpty, localizedRich, richDocSchema, richToPlainText } from "@/lib/richtext/schema";

describe("rich text schema", () => {
  it("accepts the supported structure", () => {
    const doc = {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Title" }] },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Bold", marks: [{ type: "bold" }] },
            { type: "text", text: " link", marks: [{ type: "link", attrs: { href: "https://example.com", target: "_blank" } }] },
          ],
        },
        { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "item" }] }] }] },
        { type: "image", attrs: { mediaId: "a".repeat(24), alt: "x" } },
      ],
    };
    expect(richDocSchema.safeParse(doc).success).toBe(true);
  });

  it("rejects unknown nodes, unsafe links and raw HTML", () => {
    const script = { type: "doc", content: [{ type: "html", content: "<script>alert(1)</script>" }] };
    expect(richDocSchema.safeParse(script).success).toBe(false);
    const jsLink = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] }],
    };
    expect(richDocSchema.safeParse(jsLink).success).toBe(false);
    const h1 = { type: "doc", content: [{ type: "heading", attrs: { level: 1 }, content: [] }] };
    expect(richDocSchema.safeParse(h1).success).toBe(false);
  });

  it("strips unknown attributes", () => {
    const res = richDocSchema.safeParse({
      type: "doc",
      content: [{ type: "image", attrs: { mediaId: "b".repeat(24), alt: "a", onerror: "alert(1)", src: "javascript:x" } }],
    });
    expect(res.success).toBe(true);
    expect(JSON.stringify(res.data)).not.toContain("onerror");
    expect(JSON.stringify(res.data)).not.toContain("javascript");
  });

  it("normalises empty documents and extracts plain text", () => {
    const empty = { type: "doc", content: [{ type: "paragraph" }] } as const;
    expect(isRichEmpty(empty as never)).toBe(true);
    const parsed = localizedRich.parse({ ar: empty, en: null });
    expect(parsed.ar).toBeNull();
    const doc = docFromParagraphs(["## عنوان", "فقرة أولى", "فقرة ثانية"]);
    expect(richToPlainText(doc)).toBe("عنوان فقرة أولى فقرة ثانية");
    expect(richToPlainText(doc, 8).endsWith("…")).toBe(true);
  });
});
