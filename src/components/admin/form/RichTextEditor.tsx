"use client";

import { useEffect, useState } from "react";
import { useEditor, EditorContent, Node, mergeAttributes, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useTranslations } from "next-intl";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Redo2, Undo2, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isSafeHref } from "@/lib/href";
import type { RichDoc } from "@/lib/richtext/schema";
import type { MediaAdminDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MediaPickerDialog } from "./MediaPicker";

/** Block image node that stores a Media id (the URL is only for the editor preview). */
const MediaImage = Node.create({
  name: "image",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      mediaId: { default: null },
      alt: { default: null },
      src: { default: null, rendered: true },
    };
  },
  parseHTML() {
    return [{ tag: "img[data-media-id]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["img", mergeAttributes({ "data-media-id": HTMLAttributes.mediaId, class: "my-4 max-h-80 rounded-md border" }, HTMLAttributes)];
  },
});

function attachPreviewSrc(doc: RichDoc | null, previews: Record<string, MediaAdminDTO>): RichDoc | null {
  if (!doc) return doc;
  return {
    ...doc,
    content: (doc.content ?? []).map((n) =>
      n.type === "image" ? ({ ...n, attrs: { ...n.attrs, src: previews[n.attrs.mediaId]?.thumbUrl ?? null } } as typeof n) : n,
    ),
  };
}

function ToolbarButton({ active, onClick, label, children, disabled }: { active?: boolean; onClick: () => void; label: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <Button
      type="button"
      variant={active ? "secondary" : "ghost"}
      size="icon-sm"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
    >
      {children}
    </Button>
  );
}

function Toolbar({ editor, onImage }: { editor: Editor; onImage: () => void }) {
  const t = useTranslations("admin.editor");
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const [newTab, setNewTab] = useState(false);
  const linkValid = isSafeHref(href);

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/30 p-1">
      <ToolbarButton label={t("h2")} active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
        <Heading2 />
      </ToolbarButton>
      <ToolbarButton label={t("h3")} active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
        <Heading3 />
      </ToolbarButton>
      <span className="mx-1 h-5 w-px bg-border" />
      <ToolbarButton label={t("bold")} active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
        <Bold />
      </ToolbarButton>
      <ToolbarButton label={t("italic")} active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
        <Italic />
      </ToolbarButton>
      <span className="mx-1 h-5 w-px bg-border" />
      <ToolbarButton label={t("bulletList")} active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        <List />
      </ToolbarButton>
      <ToolbarButton label={t("orderedList")} active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
        <ListOrdered />
      </ToolbarButton>
      <ToolbarButton label={t("quote")} active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
        <Quote />
      </ToolbarButton>
      <span className="mx-1 h-5 w-px bg-border" />
      <ToolbarButton
        label={t("link")}
        active={editor.isActive("link")}
        onClick={() => {
          const attrs = editor.getAttributes("link") as { href?: string; target?: string };
          setHref(attrs.href ?? "");
          setNewTab(attrs.target === "_blank");
          setLinkOpen(true);
        }}
      >
        <Link2 />
      </ToolbarButton>
      <ToolbarButton label={t("unlink")} disabled={!editor.isActive("link")} onClick={() => editor.chain().focus().unsetLink().run()}>
        <Unlink />
      </ToolbarButton>
      <ToolbarButton label={t("image")} onClick={onImage}>
        <ImagePlus />
      </ToolbarButton>
      <span className="ms-auto" />
      <ToolbarButton label={t("undo")} disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}>
        <Undo2 className="rtl:-scale-x-100" />
      </ToolbarButton>
      <ToolbarButton label={t("redo")} disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}>
        <Redo2 className="rtl:-scale-x-100" />
      </ToolbarButton>

      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("link")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Label htmlFor="rte-link">{t("linkUrl")}</Label>
            <Input id="rte-link" dir="ltr" value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://… / /contact / mailto:…" />
            {href && !linkValid && <p className="text-sm text-destructive">{t("invalidLink")}</p>}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={newTab} onChange={(e) => setNewTab(e.target.checked)} />
              {t("newTab")}
            </label>
          </div>
          <DialogFooter>
            <Button
              type="button"
              disabled={!linkValid}
              onClick={() => {
                editor.chain().focus().extendMarkRange("link").setLink({ href: href.trim(), target: newTab ? "_blank" : null }).run();
                setLinkOpen(false);
              }}
            >
              {t("apply")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * Structured rich-text editor (Tiptap). Emits JSON that is validated against a
 * strict schema on the server; there is no raw HTML editing.
 */
export function RichTextEditor({
  value,
  onChange,
  dir,
  lang,
  previews,
  onRememberMedia,
  invalid,
  label,
}: {
  value: RichDoc | null;
  onChange: (doc: RichDoc | null) => void;
  dir: "rtl" | "ltr";
  lang: string;
  previews: Record<string, MediaAdminDTO>;
  onRememberMedia: (m: MediaAdminDTO) => void;
  invalid?: boolean;
  label: string;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        code: false,
        codeBlock: false,
        strike: false,
        underline: false,
        horizontalRule: false,
        link: { openOnClick: false, autolink: true, protocols: ["http", "https", "mailto", "tel"], HTMLAttributes: { rel: "noopener noreferrer" } },
      }),
      MediaImage,
    ],
    content: attachPreviewSrc(value, previews) ?? "",
    editorProps: {
      attributes: {
        dir,
        lang,
        "aria-label": label,
        class: cn("prose-site min-h-48 max-w-none px-4 py-3 text-base outline-none", "[&_img]:max-h-72 [&_a]:text-primary"),
      },
    },
    onUpdate: ({ editor: ed }) => {
      const json = ed.getJSON() as RichDoc;
      const stripped: RichDoc = {
        type: "doc",
        content: (json.content ?? []).map((n) =>
          n.type === "image" ? ({ type: "image", attrs: { mediaId: n.attrs.mediaId, alt: n.attrs.alt ?? null } } as typeof n) : n,
        ),
      };
      onChange(ed.isEmpty ? null : stripped);
    },
  });

  // Keep the editor in sync when the form is reset externally.
  useEffect(() => {
    if (!editor || editor.isFocused) return;
    const current = JSON.stringify(editor.isEmpty ? null : editor.getJSON());
    if (value === null && editor.isEmpty) return;
    if (JSON.stringify(value) !== current) editor.commands.setContent(attachPreviewSrc(value, previews) ?? "", { emitUpdate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, editor]);

  return (
    <div className={cn("overflow-hidden rounded-md border bg-background", invalid && "border-destructive")}>
      {editor && <Toolbar editor={editor} onImage={() => setPickerOpen(true)} />}
      <EditorContent editor={editor} />
      <MediaPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        folder="general"
        onSelect={(m) => {
          onRememberMedia(m);
          editor
            ?.chain()
            .focus()
            .insertContent({ type: "image", attrs: { mediaId: m.id, alt: (lang === "ar" ? m.alt.ar : m.alt.en) || null, src: m.thumbUrl } })
            .run();
        }}
      />
    </div>
  );
}
