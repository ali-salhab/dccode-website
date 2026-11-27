"use client";

import { Fragment, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FormProvider, useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, CornerDownLeft, CornerDownRight, ExternalLink, EyeOff, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Locale, NavKind, NavLocation } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { navItemInput } from "@/lib/validation/content";
import { deleteEntity, reorderEntities, saveEntity } from "@/server/actions/entities";
import { ConfirmDialog, EmptyState, useRunAction } from "./common";
import { FormLangProvider } from "./form/context";
import { LangTabs, LocalizedField, SelectField, SwitchField, TextField } from "./form/fields";

type Item = {
  id: string;
  location: NavLocation;
  kind: NavKind;
  label: { ar: string; en: string };
  href: string;
  parent: string | null;
  order: number;
  visible: boolean;
  newTab: boolean;
};

function ItemDialog({
  open,
  onOpenChange,
  item,
  location,
  parents,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  item: Item | null;
  location: NavLocation;
  parents: Item[];
}) {
  const t = useTranslations("admin.navigation");
  const locale = useLocale() as Locale;
  const { run, pending } = useRunAction();
  const form = useForm({
    resolver: zodResolver(navItemInput) as unknown as Resolver<Record<string, unknown>>,
    values: item
      ? { ...item }
      : { location, kind: "link", label: { ar: "", en: "" }, href: "/", parent: null, order: 999, visible: true, newTab: false },
  });
  const submit = form.handleSubmit(async (values) => {
    const res = await run(() => saveEntity("navigation", item?.id ?? null, values));
    if (res.ok) onOpenChange(false);
    else if (res.fieldErrors) for (const [p, m] of Object.entries(res.fieldErrors)) form.setError(p as never, { message: m });
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? t("editItem") : t("newItem")}</DialogTitle>
        </DialogHeader>
        <FormProvider {...form}>
          <FormLangProvider>
            <form
              className="space-y-4"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <LangTabs />
              <LocalizedField name="label" label={t("label")} maxLength={80} required />
              <TextField name="href" label={t("href")} dir="ltr" maxLength={500} hint={t("hrefHint")} required />
              <SelectField
                name="kind"
                label={t("kind")}
                options={[
                  { value: "link", label: t("kinds.link") },
                  { value: "services", label: t("kinds.services") },
                ]}
              />
              {location === "header" && (
                <SelectField
                  name="parent"
                  label={t("parent")}
                  allowEmpty
                  options={parents.filter((p) => p.id !== item?.id).map((p) => ({ value: p.id, label: tl(p.label, locale) }))}
                />
              )}
              <SwitchField name="visible" label={t("visible")} />
              <SwitchField name="newTab" label={t("newTab")} />
              <DialogFooter>
                <Button type="submit" disabled={pending}>
                  {pending && <Loader2 className="animate-spin" />}
                  {t("save")}
                </Button>
              </DialogFooter>
            </form>
          </FormLangProvider>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}

/** Header/footer navigation management with nesting (one level) and ordering. */
export function NavigationManager({ items, initialLocation }: { items: Item[]; initialLocation: NavLocation }) {
  const t = useTranslations("admin.navigation");
  const locale = useLocale() as Locale;
  const { run, pending } = useRunAction();
  const [location, setLocation] = useState<NavLocation>(initialLocation);
  const [editing, setEditing] = useState<Item | null>(null);
  const [open, setOpen] = useState(false);

  const scoped = items.filter((i) => i.location === location);
  const roots = scoped.filter((i) => !i.parent).sort((a, b) => a.order - b.order);
  const childrenOf = (id: string) => scoped.filter((i) => i.parent === id).sort((a, b) => a.order - b.order);

  const reorder = (list: Item[], index: number, delta: number) => {
    const ids = list.map((i) => i.id);
    const [x] = ids.splice(index, 1);
    ids.splice(index + delta, 0, x!);
    return run(() => reorderEntities("navigation", ids), { success: t("orderSaved") });
  };

  const setParent = (item: Item, parent: string | null) =>
    run(() => saveEntity("navigation", item.id, { ...item, parent }), { success: t("saved") });

  const Row = ({ item, list, index, depth }: { item: Item; list: Item[]; index: number; depth: number }) => {
    const prevSibling = depth === 0 && index > 0 ? list[index - 1] : null;
    return (
      <li className="flex flex-wrap items-center gap-2 p-3" style={{ paddingInlineStart: depth ? "2.5rem" : undefined }}>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-semibold">
            {tl(item.label, locale)}
            {item.kind === "services" && <Badge variant="outline">{t("kinds.services")}</Badge>}
            {!item.visible && <EyeOff className="size-4 text-muted-foreground" aria-label={t("hiddenItem")} />}
            {item.newTab && <ExternalLink className="size-3.5 text-muted-foreground" />}
          </p>
          <p className="truncate text-xs text-muted-foreground" dir="ltr">
            {item.href}
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" disabled={pending || index === 0} onClick={() => reorder(list, index, -1)} aria-label={t("moveUp")}>
          <ArrowUp />
        </Button>
        <Button variant="ghost" size="icon-sm" disabled={pending || index === list.length - 1} onClick={() => reorder(list, index, 1)} aria-label={t("moveDown")}>
          <ArrowDown />
        </Button>
        {location === "header" && depth === 0 && prevSibling && childrenOf(item.id).length === 0 && (
          <Button variant="ghost" size="icon-sm" disabled={pending} onClick={() => setParent(item, prevSibling.id)} aria-label={t("indent")} title={t("indent")}>
            <CornerDownRight className="rtl:-scale-x-100" />
          </Button>
        )}
        {depth > 0 && (
          <Button variant="ghost" size="icon-sm" disabled={pending} onClick={() => setParent(item, null)} aria-label={t("outdent")} title={t("outdent")}>
            <CornerDownLeft className="rtl:-scale-x-100" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => {
            setEditing(item);
            setOpen(true);
          }}
          aria-label={t("editItem")}
        >
          <Pencil />
        </Button>
        <ConfirmDialog
          destructive
          title={t("deleteTitle")}
          description={tl(item.label, locale)}
          onConfirm={() => run(() => deleteEntity("navigation", item.id), { success: t("deleted") })}
          trigger={
            <Button variant="ghost" size="icon-sm" aria-label={t("delete")}>
              <Trash2 className="text-destructive" />
            </Button>
          }
        />
      </li>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={location} onValueChange={(v) => setLocation(v as NavLocation)}>
          <TabsList>
            <TabsTrigger value="header">{t("header")}</TabsTrigger>
            <TabsTrigger value="footer">{t("footer")}</TabsTrigger>
          </TabsList>
        </Tabs>
        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus /> {t("newItem")}
        </Button>
      </div>
      {roots.length === 0 ? (
        <EmptyState title={t("empty")} description={t("emptyHint")} />
      ) : (
        <ul className="divide-y overflow-hidden rounded-lg border bg-card">
          {roots.map((item, i) => (
            <Fragment key={item.id}>
              <Row item={item} list={roots} index={i} depth={0} />
              {childrenOf(item.id).map((child, j, arr) => (
                <Row key={child.id} item={child} list={arr} index={j} depth={1} />
              ))}
            </Fragment>
          ))}
        </ul>
      )}
      <ItemDialog open={open} onOpenChange={setOpen} item={editing} location={location} parents={roots} />
    </div>
  );
}
