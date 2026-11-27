import { z } from "zod";
import { CONTENT_STATUSES } from "@/lib/constants";

/**
 * Error messages are translation keys (see messages/*.json → "validation").
 * Forms translate them; unknown messages fall back to a generic text.
 */
export const V = {
  required: "required",
  tooLong: "tooLong",
  tooShort: "tooShort",
  invalid: "invalid",
  invalidSlug: "invalidSlug",
  invalidUrl: "invalidUrl",
  invalidEmail: "invalidEmail",
  invalidPhone: "invalidPhone",
  invalidColor: "invalidColor",
  invalidId: "invalidId",
  passwordWeak: "passwordWeak",
  passwordMismatch: "passwordMismatch",
  consentRequired: "consentRequired",
  arabicRequired: "arabicRequired",
} as const;

export const objectId = z.string().regex(/^[a-f0-9]{24}$/i, V.invalidId);
export const optionalObjectId = z
  .union([objectId, z.literal(""), z.null()])
  .optional()
  .transform((v) => (v ? v : null));

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, V.required)
  .max(120, V.tooLong)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, V.invalidSlug);

export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, V.invalidColor);

export const statusSchema = z.enum(CONTENT_STATUSES);

import { PHONE_PATTERN as PHONE, isExternalHref, isSafeHref } from "@/lib/href";
export { isExternalHref, isSafeHref };

export const hrefSchema = z.string().trim().max(500, V.tooLong).refine(isSafeHref, V.invalidUrl);
export const optionalHref = z
  .string()
  .trim()
  .max(500, V.tooLong)
  .refine((v) => v === "" || isSafeHref(v), V.invalidUrl)
  .default("");

export const externalUrl = z
  .string()
  .trim()
  .max(500, V.tooLong)
  .refine((v) => v === "" || (/^https:\/\//i.test(v) && isSafeHref(v)), V.invalidUrl)
  .default("");

export const emailSchema = z.string().trim().toLowerCase().max(254, V.tooLong).pipe(z.email(V.invalidEmail));
export const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, V.tooLong)
  .refine((v) => v === "" || z.email().safeParse(v).success, V.invalidEmail)
  .default("");

export const phoneSchema = z.string().trim().max(30, V.tooLong).regex(PHONE, V.invalidPhone);
export const optionalPhone = z
  .string()
  .trim()
  .max(30, V.tooLong)
  .refine((v) => v === "" || PHONE.test(v), V.invalidPhone)
  .default("");

/** Localized string pair. `requireAr` makes the Arabic (primary) value mandatory. */
export function localized(max: number, opts: { requireAr?: boolean; requireBoth?: boolean } = {}) {
  const base = z.string().trim().max(max, V.tooLong);
  return z.object({
    ar: opts.requireAr || opts.requireBoth ? base.min(1, V.arabicRequired) : base.default(""),
    en: opts.requireBoth ? base.min(1, V.required) : base.default(""),
  });
}
export type LocalizedInput = z.infer<ReturnType<typeof localized>>;

export const emptyLocalized = () => ({ ar: "", en: "" });

export const ctaSchema = z.object({
  label: localized(80),
  href: optionalHref,
});

export const seoSchema = z.object({
  title: localized(120),
  description: localized(320),
  image: optionalObjectId,
  noIndex: z.boolean().default(false),
});
export type SeoInput = z.infer<typeof seoSchema>;

export const iconSchema = z.string().trim().max(40).default("");

export const orderSchema = z.coerce.number().int().min(0).max(100000).default(0);

export const isoDateOrNull = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: V.invalid });
      return z.NEVER;
    }
    return d.toISOString();
  });

export const passwordSchema = z
  .string()
  .min(10, V.passwordWeak)
  .max(128, V.tooLong)
  .refine((v) => /[A-Za-z؀-ۿ]/.test(v) && /[0-9]/.test(v), V.passwordWeak);

export const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional().default(""),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
  status: z.string().trim().max(30).optional().default(""),
  category: z.string().trim().max(30).optional().default(""),
  folder: z.string().trim().max(30).optional().default(""),
});
export type ListQuery = z.infer<typeof listQuerySchema>;

/** Escapes a user search string for use inside a MongoDB $regex. */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
