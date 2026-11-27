"use server";

import { after } from "next/server";
import { getTranslations } from "next-intl/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { ContactMessage, Service } from "@/lib/db/models";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { getSettings } from "@/lib/content/queries";
import { notifyContactMessage } from "@/lib/mail";
import { smtpConfigured } from "@/lib/env";
import { requestMeta } from "@/lib/utils/request";
import { tl } from "@/lib/i18n-utils";
import { contactFormInput } from "@/lib/validation/content";
import type { Locale } from "@/lib/constants";

export type ContactState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};

const FIELDS = ["name", "phone", "email", "company", "service", "subject", "message"] as const;

export async function submitContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const locale: Locale = formData.get("locale") === "en" ? "en" : "ar";
  const [t, tv] = await Promise.all([
    getTranslations({ locale, namespace: "public.contact" }),
    getTranslations({ locale, namespace: "validation" }),
  ]);
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "").slice(0, 5000)]));

  // Spam traps: a hidden honeypot field and a minimum fill time. Bots get a
  // neutral success response so they learn nothing.
  const honeypot = String(formData.get("website") ?? "");
  const startedAt = Number(formData.get("startedAt") ?? 0);
  const elapsed = Date.now() - startedAt;
  if (honeypot || !startedAt || elapsed < 2500 || elapsed > 1000 * 60 * 60 * 24) {
    return { status: "success", message: t("success") };
  }

  try {
    const settings = await getSettings();
    if (!settings.contact.formEnabled) return { status: "error", message: t("disabled"), values };

    const meta = await requestMeta();
    const limit = await consumeRateLimit(`contact:${meta.ipHash}`, 5, 15 * 60);
    if (!limit.allowed) return { status: "error", message: t("rateLimited"), values };

    const parsed = contactFormInput.safeParse({
      ...values,
      consent: formData.get("consent") === "on",
      locale,
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!fieldErrors[key]) fieldErrors[key] = tv.has(issue.message) ? tv(issue.message) : tv("invalid");
      }
      return { status: "error", message: t("fixErrors"), fieldErrors, values };
    }
    const data = parsed.data;

    await connectDB();
    let serviceName = "";
    if (data.service) {
      const svc = await Service.findOne({ _id: new Types.ObjectId(data.service), status: "published" }).select("title").lean();
      if (svc) serviceName = tl(svc.title, locale);
    }

    const doc = await ContactMessage.create({
      name: data.name,
      phone: data.phone,
      email: data.email,
      company: data.company,
      service: serviceName && data.service ? new Types.ObjectId(data.service) : null,
      serviceName,
      subject: data.subject,
      message: data.message,
      consentAt: new Date(),
      locale,
      ipHash: meta.ipHash,
      userAgent: meta.userAgent,
      notification: { status: smtpConfigured() ? "pending" : "disabled", attempts: 0, error: "", sentAt: null },
    });

    // The message is safely stored; e-mail is sent after the response.
    if (smtpConfigured()) {
      const id = String(doc._id);
      after(() => notifyContactMessage(id).catch((err) => console.error("[contact] notify failed", err)));
    }

    return { status: "success", message: tl(settings.contact.successMessage, locale) || t("success") };
  } catch (err) {
    console.error("[contact] submission failed", err);
    return { status: "error", message: t("errorGeneric"), values };
  }
}
