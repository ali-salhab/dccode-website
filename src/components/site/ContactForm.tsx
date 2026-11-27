"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { submitContact, type ContactState } from "@/app/[locale]/contact/actions";
import type { Locale } from "@/lib/constants";
import { cn } from "@/lib/utils";

type Props = {
  locale: Locale;
  services: { id: string; title: string }[];
  defaultService?: string;
  privacyNotice: string;
};

const initial: ContactState = { status: "idle" };

export function ContactForm({ locale, services, defaultService, privacyNotice }: Props) {
  const t = useTranslations("public.contact");
  const [state, action, pending] = useActionState(submitContact, initial);
  const [startedAt, setStartedAt] = useState(0);
  const uid = useId();

  useEffect(() => setStartedAt(Date.now()), []);

  if (state.status === "success") {
    return (
      <div role="status" className="flex flex-col items-center justify-center gap-5 py-16 text-center">
        <CheckCircle2 className="size-16 text-gold" strokeWidth={1.3} aria-hidden="true" />
        <h2 className="font-display text-2xl font-bold text-ink">{t("successTitle")}</h2>
        <p className="max-w-md leading-relaxed text-text/70">{state.message}</p>
      </div>
    );
  }

  const v = state.values ?? {};
  const err = state.fieldErrors ?? {};
  const field = (name: string) => ({
    id: `${uid}-${name}`,
    name,
    "aria-invalid": err[name] ? true : undefined,
    "aria-describedby": err[name] ? `${uid}-${name}-error` : undefined,
    className: cn(
      "w-full border bg-white px-4 py-3 text-ink outline-none transition-colors placeholder:text-text/35 focus:border-gold focus:ring-2 focus:ring-gold/20",
      err[name] ? "border-red-500" : "border-ink/15",
    ),
  });
  const label = (name: string, text: string, required = false) => (
    <label htmlFor={`${uid}-${name}`} className="mb-2 block text-sm font-semibold text-ink">
      {text}
      {required ? <span className="ms-1 text-gold-dark" aria-hidden="true">*</span> : <span className="ms-2 text-xs font-normal text-text/45">{t("optional")}</span>}
    </label>
  );
  const error = (name: string) =>
    err[name] ? (
      <p id={`${uid}-${name}-error`} className="mt-1.5 text-sm text-red-600">
        {err[name]}
      </p>
    ) : null;

  return (
    <form action={action} noValidate className="space-y-6" aria-describedby={state.status === "error" ? `${uid}-form-error` : undefined}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="startedAt" value={startedAt} />
      {/* Honeypot: invisible to people, tempting to bots. */}
      <div aria-hidden="true" className="absolute -start-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${uid}-website`}>Website</label>
        <input id={`${uid}-website`} type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {state.status === "error" && state.message && (
        <p id={`${uid}-form-error`} role="alert" className="border-s-4 border-red-500 bg-red-50 p-4 text-sm text-red-800">
          {state.message}
        </p>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          {label("name", t("name"), true)}
          <input {...field("name")} type="text" required maxLength={120} autoComplete="name" defaultValue={v.name} />
          {error("name")}
        </div>
        <div>
          {label("company", t("company"))}
          <input {...field("company")} type="text" maxLength={160} autoComplete="organization" defaultValue={v.company} />
          {error("company")}
        </div>
        <div>
          {label("phone", t("phone"))}
          <input {...field("phone")} type="tel" maxLength={30} autoComplete="tel" dir="ltr" defaultValue={v.phone} className={cn(field("phone").className, "text-start")} />
          {error("phone")}
        </div>
        <div>
          {label("email", t("email"))}
          <input {...field("email")} type="email" maxLength={254} autoComplete="email" dir="ltr" defaultValue={v.email} className={cn(field("email").className, "text-start")} />
          {error("email")}
        </div>
      </div>
      <p className="-mt-3 text-xs text-text/55">{t("contactMethodHint")}</p>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          {label("service", t("service"))}
          <select {...field("service")} defaultValue={v.service ?? defaultService ?? ""}>
            <option value="">{t("servicePlaceholder")}</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          {label("subject", t("subject"))}
          <input {...field("subject")} type="text" maxLength={200} defaultValue={v.subject} />
          {error("subject")}
        </div>
      </div>

      <div>
        {label("message", t("message"), true)}
        <textarea {...field("message")} rows={6} required minLength={10} maxLength={5000} defaultValue={v.message} />
        {error("message")}
      </div>

      <div>
        <label className="flex items-start gap-3 text-sm leading-relaxed text-text/75">
          <input
            type="checkbox"
            name="consent"
            required
            className="mt-1 size-4 shrink-0 accent-[var(--brand-accent)]"
            aria-invalid={err.consent ? true : undefined}
            aria-describedby={err.consent ? `${uid}-consent-error` : undefined}
          />
          <span>
            {privacyNotice || t("consent")}{" "}
            <Link href="/privacy" className="font-semibold text-ink underline decoration-gold underline-offset-4">
              {t("privacyLink")}
            </Link>
          </span>
        </label>
        {err.consent && (
          <p id={`${uid}-consent-error`} className="mt-1.5 text-sm text-red-600">
            {err.consent}
          </p>
        )}
      </div>

      <button type="submit" disabled={pending} className="btn btn-gold w-full sm:w-auto disabled:opacity-70">
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4 rtl:-scale-x-100" aria-hidden="true" />}
        {pending ? t("sending") : t("submit")}
      </button>
    </form>
  );
}
