"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Mail, Phone, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MESSAGE_STATUSES } from "@/lib/constants";
import type { ContactMessageDTO } from "@/lib/types";
import { deleteMessage, resendNotification, saveMessageNotes, setMessageStatus } from "@/server/actions/messages";
import { ConfirmDialog, StatusBadge, useFormatDate, useRunAction } from "./common";
import { SocialIcon, whatsappLink } from "@/components/site/SocialIcons";

export function MessageDetail({ message }: { message: ContactMessageDTO }) {
  const t = useTranslations("admin.messages");
  const tc = useTranslations("admin.common");
  const ts = useTranslations("admin.status");
  const fmt = useFormatDate();
  const router = useRouter();
  const { run, pending } = useRunAction();
  const [notes, setNotes] = useState(message.notes);
  const wa = message.phone ? whatsappLink(message.phone) : null;

  const rows: [string, string][] = [
    [t("name"), message.name],
    [t("phone"), message.phone],
    [t("email"), message.email],
    [t("company"), message.company],
    [t("service"), message.serviceName],
    [t("subject"), message.subject],
    [t("language"), message.locale === "ar" ? "العربية" : "English"],
    [t("received"), fmt(message.createdAt, true)],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <section className="rounded-xl border bg-card p-6">
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="font-medium" dir={/^[\x00-\x7F]*$/.test(v) ? "ltr" : undefined} style={{ textAlign: "start" }}>
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 border-t pt-6">
            <p className="mb-2 text-xs text-muted-foreground">{t("message")}</p>
            {/* Rendered as plain text: user input is never interpreted as HTML. */}
            <p className="whitespace-pre-wrap break-words leading-relaxed">{message.message}</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {message.email && (
              <Button variant="outline" asChild>
                <a href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject || ""}`)}`}>
                  <Mail /> {t("replyEmail")}
                </a>
              </Button>
            )}
            {message.phone && (
              <Button variant="outline" asChild>
                <a href={`tel:${message.phone.replace(/\s/g, "")}`}>
                  <Phone /> {t("call")}
                </a>
              </Button>
            )}
            {wa && (
              <Button variant="outline" asChild>
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  <SocialIcon network="whatsapp" /> WhatsApp
                </a>
              </Button>
            )}
          </div>
        </section>
        <section className="rounded-xl border bg-card p-6">
          <label htmlFor="notes" className="mb-2 block text-sm font-semibold">
            {t("notes")}
          </label>
          <Textarea id="notes" rows={4} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("notesPlaceholder")} />
          <Button className="mt-3" size="sm" disabled={pending || notes === message.notes} onClick={() => run(() => saveMessageNotes(message.id, notes))}>
            {tc("save")}
          </Button>
        </section>
      </div>
      <aside className="space-y-6">
        <section className="space-y-4 rounded-xl border bg-card p-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">{tc("status")}</span>
            <StatusBadge status={message.status} />
          </div>
          <Select value={message.status} onValueChange={(v) => run(() => setMessageStatus(message.id, v))} disabled={pending}>
            <SelectTrigger className="w-full" aria-label={tc("status")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MESSAGE_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {ts(s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </section>
        <section className="space-y-3 rounded-xl border bg-card p-6">
          <p className="text-sm font-semibold">{t("emailNotification")}</p>
          <p className="text-sm text-muted-foreground">
            {t(`notify.${message.notification.status}`)}
            {message.notification.error && <span className="mt-1 block break-words text-xs text-destructive" dir="ltr">{message.notification.error}</span>}
          </p>
          {(message.notification.status === "failed" || message.notification.status === "pending") && (
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => resendNotification(message.id), { success: t("resent") })}>
              <RefreshCw /> {t("resend")}
            </Button>
          )}
        </section>
        <ConfirmDialog
          destructive
          title={t("deleteTitle")}
          description={t("deleteText", { count: 1 })}
          onConfirm={async () => {
            const res = await run(() => deleteMessage(message.id), { success: tc("deleted"), refresh: false });
            if (res.ok) router.push("/admin/messages");
          }}
          trigger={
            <Button variant="destructive" className="w-full">
              <Trash2 /> {tc("delete")}
            </Button>
          }
        />
      </aside>
    </div>
  );
}
