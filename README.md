# DC CODE — Website & CMS

Bilingual (Arabic-first, RTL / English LTR) corporate website and custom content
management system for **كود العاصمة للمقاولات — DC CODE Contracting**.

One Next.js application contains the public website, the admin dashboard
(`/admin`), authentication, API routes, Server Actions and the media pipeline.
It runs on a single Hetzner VPS with MongoDB in a separate Docker container and
uploaded images stored on a persistent host directory. There are no external
CMS, database, image-hosting or authentication services.

- Deployment guide: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- Staff guide (Arabic): [docs/ADMIN-GUIDE.ar.md](docs/ADMIN-GUIDE.ar.md)

---

## Stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack, `output: "standalone"`), React 19, TypeScript (strict) |
| Styling / UI | Tailwind CSS 4, shadcn/ui (Radix, RTL), Lucide, Motion (admin only), Embla, Sonner |
| Forms / validation | React Hook Form + Zod 4 (same schemas on client and server) |
| Admin tables | TanStack Table v9 (server-side search, filters, pagination) |
| Rich text | Tiptap 3 editor → validated JSON (no stored HTML) |
| i18n | next-intl 4 (`/ar`, `/en`; default locale configurable in the CMS) |
| Data | MongoDB 8 (Docker) + Mongoose 9 |
| Auth | Self-hosted sessions (MongoDB), Argon2id (`@node-rs/argon2`) |
| Media | Sharp → WebP + AVIF variants on the local filesystem, served by Nginx |
| Email | Nodemailer (optional, Namecheap Private Email over SMTP 587/STARTTLS) |
| Tests | Vitest (+ in-memory MongoDB), Playwright, ESLint, `tsc` |
| Ops | Docker Compose, Nginx, Let's Encrypt, GitHub Actions → GHCR, cron backups |

## Architecture

```
Browser ──HTTPS──▶ Nginx ──▶ Next.js app (container, non-root)
                    │            │  public site · /admin · Server Actions · /api
                    │            ├──▶ MongoDB (container, private network, no published port)
                    │            └──▶ /app/uploads  (host: /srv/dccode/uploads, read-write)
                    └── /uploads/* served directly from the same host directory (read-only)
```

Key decisions:

- **Rendering & caching.** Public pages render on request (`force-dynamic`), so
  `next build` never touches the database and CI builds need no secrets.
  Database reads go through a small in-process cache (`src/lib/cache.ts`) tagged
  per content type. Every admin mutation invalidates the affected tags and calls
  `revalidatePath`, so published changes are visible immediately; a 5-minute
  TTL covers direct database edits. Next's Cache Components were evaluated and
  not used because they would prerender database content at build time.
- **Authentication.** Auth.js v5 is still in beta and its Credentials provider
  only supports stateless JWT sessions. Instead, sessions are random 256-bit
  tokens stored as SHA-256 hashes in MongoDB (TTL index), sent in an HttpOnly,
  SameSite=Lax, `__Host-` cookie (Secure in production), with absolute and idle
  expiry and server-side revocation. Every protected Server Action and Route
  Handler calls `authorize(permission)` itself; the proxy redirect is only a
  convenience.
- **Media.** Uploads are verified by magic bytes (JPEG, PNG, WebP, AVIF only),
  decoded with Sharp under a pixel limit (decompression-bomb protection),
  auto-rotated, stripped of metadata (EXIF/GPS) and re-encoded into responsive
  WebP/AVIF variants with UUID filenames. Originals are not kept. MongoDB stores
  metadata only. Content documents keep an indexed `mediaRefs` list, so an image
  that is in use cannot be deleted and the media library shows where it is used.
- **Rich text** is stored as a strict JSON subset of the Tiptap schema
  (headings, paragraphs, bold, italic, lists, quotes, safe links, images by
  media id), validated with Zod and rendered to React elements — there is no
  `dangerouslySetInnerHTML` for user content.
- **Homepage sections** are a typed registry (`src/lib/content/defaults.ts` +
  `src/components/site/sections/HomeSections.tsx`): editors control order,
  visibility, status and the fields each section supports, not arbitrary HTML.

## Local development

Requirements: Node.js 22.12+ (24 recommended) and pnpm 10. Docker is optional.

```bash
pnpm install
cp .env.example .env.local          # then set AUTH_SECRET (openssl rand -base64 48)
pnpm db:dev                         # terminal 1: local MongoDB on :27018 (data in ~/.dccode-dev/mongo)
pnpm db:seed                        # bootstrap content + clearly labelled sample content
pnpm admin:create                   # interactive; or ADMIN_EMAIL/ADMIN_NAME/ADMIN_PASSWORD env vars
pnpm dev                            # http://localhost:3000  →  /ar , /en , /admin
```

`pnpm db:dev` downloads a real MongoDB binary once (via mongodb-memory-server)
and persists data outside the project. With Docker you can use
`docker compose -f docker-compose.dev.yml up -d` instead (see that file for the
connection string).

### Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` / `pnpm build` / `pnpm start` | Next.js |
| `pnpm typecheck` | Route type generation + `tsc --noEmit` |
| `pnpm lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `pnpm i18n:check` | Verifies every translation key used in code exists in Arabic and English |
| `pnpm test` | Vitest unit + integration tests (spins up an in-memory MongoDB) |
| `pnpm test:e2e` | Playwright against `next start` with an isolated seeded database (run `pnpm build` first) |
| `pnpm db:seed [--no-samples]` | Idempotent seed: settings, pages, sections, navigation, services (+ samples) |
| `pnpm admin:create [--role=ADMIN] [--reset-password]` | Create an admin or reset a password |
| `pnpm build:scripts` | Bundles seed/create-admin into `dist-scripts/*.cjs` for the Docker image |
| `pnpm check` | typecheck + lint + i18n + unit tests |

## Project structure

```
src/
  app/
    [locale]/            public website (ar/en): home, about, services, projects, previous-works,
                         management, contact, privacy, terms, 404
    admin/               CMS: login + (panel)/… modules (21 modules, see sidebar)
    api/                 media upload/replace, preview (draft mode), OG images, health
    uploads/[...path]/   serves media when running without Nginx (development/tests)
    route.ts             "/" → default locale from settings
    sitemap.ts robots.ts
  components/site/       public UI (hero, StarParticles, sections, cards, lightbox, contact form…)
  components/admin/      dashboard shell, data table, forms, media library, editors
  components/ui/         shadcn/ui primitives
  lib/
    db/                  Mongoose connection + models (User, Session, SiteSettings, HomeSection,
                         HeroSlide, Page, Service, Project, ProjectCategory, GalleryItem, Statistic,
                         Client, Certificate, ManagementMessage, Media, ContactMessage,
                         NavigationItem, AuditLog, RateLimit)
    auth/                sessions, Argon2id, permissions, guards, MongoDB rate limiter
    media/               signature detection, Sharp pipeline, local storage adapter, usage tracking
    content/             cached public queries, DTO mapping, defaults & section registry
    validation/          Zod schemas shared by forms and Server Actions
    richtext/            rich-text schema & helpers
  server/                admin Server Actions, CRUD layer, admin queries
  i18n/ proxy.ts         next-intl routing, CSP nonce, admin redirect
messages/ar.json en.json translations (public + admin)
scripts/                 seed, create-admin, dev DB, e2e server, i18n checker
deploy/                  Nginx, MongoDB init, server/backup/restore/deploy scripts, env examples
tests/ e2e/              Vitest and Playwright suites
```

## Roles

| Role | Can |
| --- | --- |
| `SUPER_ADMIN` | Everything, including user management |
| `ADMIN` | Content (create, edit, publish, delete), media, messages, navigation, SEO, settings, activity log |
| `EDITOR` | Create and edit content (saved as drafts; cannot publish, delete or change status), upload media, edit alt text |

There is no public registration. The first account is created with
`pnpm admin:create` (or `node scripts/create-admin.cjs` inside the container).
Users cannot demote or deactivate themselves, and the last active super admin
cannot be removed.

## Content & trust rules

- No achievements, clients, certificates or figures are invented. Statistics are
  hidden until an admin marks them **verified** and publishes them; the clients
  and certificates sections stay hidden until real entries exist.
- Seeded projects and previous works are flagged `isSample`: they show a
  "Sample content" badge, a notice on the project page, are `noindex` and are
  excluded from the sitemap. The dashboard warns while any are published.
- All company details (names, logo, colours, phones, email, WhatsApp, address,
  hours, social links, default language, SEO) are edited in **Settings**.

## Security summary

CSP with per-request nonces (`src/proxy.ts`), HSTS/X-Frame-Options/nosniff/
Referrer-Policy/Permissions-Policy, Server Action origin checks plus same-origin
checks on upload routes, HttpOnly session cookies, Argon2id, login rate limiting
per IP and per account with temporary lockout, audit log of all admin actions,
Zod validation on every input, regex-escaped search, no raw HTML rendering,
upload signature/pixel/size limits with path-traversal-proof storage keys,
Nginx serving only `.webp`/`.avif` from `/uploads/` with a sandbox CSP, MongoDB
reachable only on an internal Docker network with a least-privilege user, admin
routes `noindex` and excluded from `robots.txt`.

## Testing

- `pnpm test` — 43 unit/integration tests: validation and safe links, rich-text
  sanitisation, slugs, permissions, file signatures, the Sharp pipeline (EXIF
  stripping, size caps, pixel bombs), storage path traversal, Argon2id, unique
  slugs, media usage tracking, rate limiting (incl. concurrency), contact
  notification fallback and retention.
- `pnpm test:e2e` — 19 Playwright tests: locale routing and RTL/LTR, language
  switch, structured data and hreflang, sample labelling, filters, lightbox,
  404 status, security headers, robots/sitemap, contact form, admin auth,
  service create → publish → public page, duplicate slugs, uploads (incl. a
  disguised file), messages inbox, editor restrictions, logout, mobile drawer.

## Launch checklist

1. Replace sample projects and previous works with real, approved ones (or delete them).
2. Upload the real logo (light + dark versions) and favicon in **Settings**.
3. Enter the official phone numbers, WhatsApp, address, working hours and social links.
4. Confirm or edit all texts (about, vision, mission, values, services, management message).
5. Enter real statistics and mark them **verified** only once the company confirms them.
6. Review the privacy policy and terms with the company's legal advisor.
7. Configure SMTP (optional) and use **Settings → Contact & email → Test SMTP connection**.
8. Verify `https://dccodee.com/sitemap.xml` and submit it in Google Search Console.

## Reference site

The visual direction was informed by an analysis of etijahnajd.com (desktop and
mobile captures): dark navy + gold palette, cinematic hero with particles,
section eyebrows, image service cards, project overlays, counters and a
four-column footer. No code, logos, images or text were copied. DC CODE adds
its own identity: geometric emblem, blueprint-grid surfaces, architectural
corner brackets, alternating dark/light sections and Reem Kufi / Cairo /
Manrope typography (self-hosted through `next/font`).
