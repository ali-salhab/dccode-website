import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { ContactMessage, type IContactMessage, type Lean } from "@/lib/db/models";
import { env, siteUrl, smtpConfigured } from "@/lib/env";

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!transporter) {
    const e = env();
    transporter = nodemailer.createTransport({
      host: e.SMTP_HOST,
      port: e.SMTP_PORT,
      // 465 = implicit TLS; 587 = STARTTLS (required). Hetzner blocks 465 by default, so 587 is recommended.
      secure: e.SMTP_SECURE,
      requireTLS: !e.SMTP_SECURE,
      auth: { user: e.SMTP_USER, pass: e.SMTP_PASSWORD },
      connectionTimeout: 15_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      tls: { minVersion: "TLSv1.2" },
    });
  }
  return transporter;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Strips CR/LF so user input can never inject e-mail headers. */
function headerSafe(s: string): string {
  return s.replace(/[\r\n]+/g, " ").slice(0, 200);
}

export function buildNotification(msg: Pick<IContactMessage, "name" | "phone" | "email" | "company" | "serviceName" | "subject" | "message" | "locale">, id: string) {
  const rows: [string, string][] = [
    ["Name / الاسم", msg.name],
    ["Phone / الهاتف", msg.phone],
    ["Email / البريد", msg.email],
    ["Company / الشركة", msg.company],
    ["Service / الخدمة", msg.serviceName],
    ["Subject / الموضوع", msg.subject],
    ["Language", msg.locale],
  ].filter(([, v]) => v) as [string, string][];
  const link = `${siteUrl()}/admin/messages/${id}`;
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${msg.message}\n\n${link}`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#17202A">
<table cellpadding="6" style="border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="color:#666">${escapeHtml(k)}</td><td><strong>${escapeHtml(v)}</strong></td></tr>`)
    .join("")}</table>
<p style="white-space:pre-wrap;border-inline-start:3px solid #C9A66B;padding:8px 12px;background:#F8FAFC">${escapeHtml(msg.message)}</p>
<p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p></div>`;
  const subject = headerSafe(`[DC CODE] ${msg.subject || msg.serviceName || "New contact message"} — ${msg.name}`);
  return { subject, text, html };
}

/**
 * Sends the admin notification for a stored contact message. The message is
 * always saved first; any SMTP failure is recorded and never loses data.
 */
export async function notifyContactMessage(id: string): Promise<void> {
  await connectDB();
  if (!smtpConfigured()) {
    await ContactMessage.updateOne({ _id: new Types.ObjectId(id) }, { $set: { "notification.status": "disabled" } });
    return;
  }
  const msg = await ContactMessage.findById(id).lean<Lean<IContactMessage>>();
  if (!msg) return;
  const e = env();
  const { subject, text, html } = buildNotification(msg, id);
  try {
    await getTransporter().sendMail({
      from: e.SMTP_FROM || e.SMTP_USER,
      to: e.CONTACT_EMAIL || e.SMTP_USER,
      ...(msg.email ? { replyTo: headerSafe(msg.email) } : {}),
      subject,
      text,
      html,
    });
    await ContactMessage.updateOne(
      { _id: msg._id },
      { $set: { "notification.status": "sent", "notification.sentAt": new Date(), "notification.error": "" }, $inc: { "notification.attempts": 1 } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[mail] contact notification failed", message);
    await ContactMessage.updateOne(
      { _id: msg._id },
      { $set: { "notification.status": "failed", "notification.error": message.slice(0, 500) }, $inc: { "notification.attempts": 1 } },
    );
  }
}

export async function verifySmtp(): Promise<{ ok: boolean; error?: string }> {
  if (!smtpConfigured()) return { ok: false, error: "SMTP is not configured" };
  try {
    await getTransporter().verify();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
