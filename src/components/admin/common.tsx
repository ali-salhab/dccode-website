"use client";

import { useCallback, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Inbox, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import type { ActionResult } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-heading text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  published: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  draft: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
  archived: "bg-zinc-500/12 text-zinc-600 dark:text-zinc-300 border-zinc-500/25",
  NEW: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
  READ: "bg-zinc-500/12 text-zinc-600 dark:text-zinc-300 border-zinc-500/25",
  IN_PROGRESS: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
  RESOLVED: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  ARCHIVED: "bg-zinc-500/12 text-zinc-500 border-zinc-500/25",
};

export function StatusBadge({ status }: { status: string }) {
  const t = useTranslations("admin.status");
  return (
    <Badge variant="outline" className={cn("font-medium", STATUS_STYLES[status])}>
      {t.has(status) ? t(status) : status}
    </Badge>
  );
}

/** Translates an action error key (admin.errors.*) with a generic fallback. */
export function useErrorText() {
  const t = useTranslations("admin.errors");
  return useCallback((key: string | undefined) => (key && t.has(key) ? t(key) : t("server")), [t]);
}

/**
 * Runs a Server Action, shows a translated toast and refreshes server data.
 * Returns the action result so callers can react to field errors.
 */
export function useRunAction() {
  const router = useRouter();
  const errorText = useErrorText();
  const t = useTranslations("admin.common");
  const [pending, setPending] = useState(false);

  const run = useCallback(
    async <T,>(
      action: () => Promise<ActionResult<T>>,
      opts: { success?: string | false; refresh?: boolean } = {},
    ): Promise<ActionResult<T>> => {
      setPending(true);
      try {
        const res = await action();
        if (res.ok) {
          if (opts.success !== false) toast.success(opts.success ?? t("saved"));
          if (opts.refresh !== false) router.refresh();
        } else {
          if (res.error === "unauthenticated") router.push("/admin/login");
          toast.error(errorText(res.error));
        }
        return res;
      } catch (err) {
        console.error(err);
        toast.error(errorText("network"));
        return { ok: false, error: "network" };
      } finally {
        setPending(false);
      }
    },
    [router, errorText, t],
  );
  return { run, pending };
}

export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  destructive,
  onConfirm,
}: {
  trigger: ReactNode;
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => Promise<unknown> | void;
}) {
  const t = useTranslations("admin.common");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? "destructive" : "default"}
            disabled={busy}
            onClick={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await onConfirm();
                setOpen(false);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="animate-spin" />}
            {confirmLabel ?? t("confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
      <Inbox className="size-10 text-muted-foreground/60" strokeWidth={1.4} />
      <p className="font-semibold">{title}</p>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}

export function Thumb({ src, alt = "" }: { src: string | null | undefined; alt?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className="size-12 shrink-0 rounded-md border object-cover" loading="lazy" />
  ) : (
    <span className="block size-12 shrink-0 rounded-md border bg-muted" />
  );
}

/** Locale-aware date formatting in the Damascus time zone (identical on server and client). */
export function useFormatDate() {
  const locale = useLocale();
  return useCallback(
    (iso: string | null | undefined, withTime = false) => {
      if (!iso) return "—";
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "—";
      return new Intl.DateTimeFormat(locale === "ar" ? "ar-SY" : "en-GB", {
        timeZone: "Asia/Damascus",
        ...(withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }),
      }).format(d);
    },
    [locale],
  );
}
