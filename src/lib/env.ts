import "server-only";
import { z } from "zod";

const bool = (def: boolean) =>
  z
    .enum(["true", "false", "1", "0", "yes", "no", ""])
    .optional()
    .transform((v) => (v === undefined || v === "" ? def : ["true", "1", "yes"].includes(v)));

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  SITE_URL: z.url().default("http://localhost:3000"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  COOKIE_SECURE: bool(process.env.NODE_ENV === "production"),
  TRUST_PROXY: bool(false),
  SESSION_MAX_AGE_HOURS: z.coerce.number().int().min(1).max(720).default(12),
  SESSION_IDLE_TIMEOUT_MINUTES: z.coerce.number().int().min(5).max(1440).default(120),

  UPLOAD_DIR: z.string().default("./storage/uploads"),
  UPLOAD_PUBLIC_PATH: z.string().default("/uploads"),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(10 * 1024 * 1024),
  IMAGE_MAX_INPUT_PIXELS: z.coerce.number().int().positive().default(60_000_000),
  IMAGE_MAX_DIMENSION: z.coerce.number().int().positive().default(12_000),
  IMAGE_WEBP_QUALITY: z.coerce.number().int().min(30).max(100).default(80),
  IMAGE_AVIF_ENABLED: bool(true),
  IMAGE_AVIF_QUALITY: z.coerce.number().int().min(20).max(100).default(55),

  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: bool(false),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASSWORD: z.string().optional().default(""),
  SMTP_FROM: z.string().optional().default(""),
  CONTACT_EMAIL: z.string().optional().default(""),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

/**
 * Validated server environment. Parsed lazily so that `next build` (which runs
 * without secrets or a database) never needs real values.
 */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

export function siteUrl(): string {
  const raw = process.env.SITE_URL || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function smtpConfigured(): boolean {
  const e = env();
  return Boolean(e.SMTP_HOST && e.SMTP_USER && e.SMTP_PASSWORD && (e.CONTACT_EMAIL || e.SMTP_USER));
}
