# Deployment — Hetzner VPS + Namecheap

This guide takes a new Hetzner Cloud server to a running HTTPS site at
`https://dccodee.com`, with automatic deployments from GitHub.

Everything runs on one server:

| Service | Image | Exposed |
| --- | --- | --- |
| `nginx` | `nginx:1.28-alpine` | ports 80, 443 |
| `app` | `ghcr.io/<owner>/<repo>` (built by GitHub Actions) | internal only |
| `mongodb` | `mongo:8.0` | internal Docker network only (no internet, no published port) |
| `certbot` | `certbot/certbot` | renews certificates |

Persistent data on the host (survives rebuilds, redeploys and reboots):

```
/srv/dccode/
  app/        docker-compose.yml, deploy/, .env, app.env   (synced by the workflow)
  mongo/      MongoDB data files
  uploads/    processed images (owned by uid 1001, mounted rw in app, ro in nginx)
  backups/    daily MongoDB dumps + uploads archives
  certbot/    Let's Encrypt state and webroot
```

## 1. Create the server (Hetzner Cloud)

- Image: **Ubuntu 24.04**. Type: CX22 (2 vCPU, 4 GB) or larger is comfortable.
  For an Arm (CAX) server set the GitHub repository variable
  `DOCKER_PLATFORMS=linux/arm64`.
- Add your SSH key. Optionally enable Hetzner's cloud firewall with TCP 22, 80, 443.
- Note the IPv4 (and IPv6) address.

## 2. DNS at Namecheap

Domain List → **Manage** → **Advanced DNS** for `dccodee.com`:

| Type | Host | Value |
| --- | --- | --- |
| A | `@` | server IPv4 |
| A | `www` | server IPv4 |
| AAAA | `@` / `www` | server IPv6 (optional) |

Private Email records (MX, SPF, DKIM, autodiscover) are added automatically
when Namecheap Private Email is activated with Namecheap DNS. Check that these
exist: MX `mx1.privateemail.com` / `mx2.privateemail.com`, TXT `@`
`v=spf1 include:spf.privateemail.com ~all`, the DKIM TXT record shown in the
Private Email dashboard, and add a DMARC record such as
TXT `_dmarc` → `v=DMARC1; p=quarantine; rua=mailto:info@dccodee.com`.

## 3. Prepare the server

```bash
scp deploy/scripts/server-setup.sh root@SERVER_IP:/root/
ssh root@SERVER_IP bash /root/server-setup.sh
```

This installs Docker, enables UFW (22/80/443), fail2ban and automatic security
updates, creates the `deploy` user (member of the `docker` group) and the
`/srv/dccode` directories, and installs the daily backup cron job.

Add the GitHub Actions deploy key (see step 5) to
`/home/deploy/.ssh/authorized_keys`.

## 4. Configuration files

As `deploy` in `/srv/dccode/app`, create two files from the examples in
`deploy/` (`chmod 600` both):

- `.env` ← `deploy/compose.env.example` — image name, domain, data root and the
  MongoDB root / application / backup passwords.
- `app.env` ← `deploy/app.env.example` — `SITE_URL`, `MONGODB_URI` (using the
  application user and the `mongodb` service name), `AUTH_SECRET`, image
  settings and optional SMTP.

Generate secrets with `openssl rand -base64 36 | tr -d '/+=' | head -c 40`.
The application never receives the MongoDB root or backup credentials, and
MongoDB is never published on the host.

On the first start MongoDB runs `deploy/mongo/init/01-create-users.sh`, which
creates `dccode_app` (readWrite on `dccode` only) and `dccode_backup`.

## 5. GitHub configuration

Repository → Settings:

- **Secrets → Actions**: `VPS_HOST`, `VPS_USER` (`deploy`), `VPS_SSH_KEY`
  (private key whose public half is in `authorized_keys`), optional `VPS_PORT`.
- **Environments**: create `production` (optionally with required reviewers).
- **Variables** (optional): `DOCKER_PLATFORMS=linux/arm64` for Arm servers.

Workflows:

- `CI` — on every push/PR: type check, lint, i18n check, unit tests,
  production build and Playwright tests; PRs also build the Docker image.
- `Deploy` — after CI succeeds on `main` (or manually): builds and pushes
  `ghcr.io/<owner>/<repo>:sha-<commit>` and `:latest`, copies
  `docker-compose.yml` and `deploy/` to the server, logs in to GHCR with the
  short-lived workflow token, and runs `deploy/scripts/deploy.sh`, which pulls
  the image, restarts the stack and waits for the health check. Rollback:
  run the workflow manually with an earlier `sha-…` tag.

## 6. First deployment and HTTPS

1. Push to `main` (or run **Deploy** manually) so the image exists and the files
   are on the server.
2. Obtain the certificate once DNS resolves to the server:
   ```bash
   cd /srv/dccode/app
   DOMAIN=dccodee.com EMAIL=info@dccodee.com bash deploy/scripts/init-letsencrypt.sh
   ```
   (`STAGING=1` tests against the Let's Encrypt staging CA.) Renewals run in the
   `certbot` container; Nginx reloads every 6 hours to pick them up.
3. Seed the initial structure and create the first administrator:
   ```bash
   docker compose exec app node scripts/seed.cjs              # add --no-samples to skip demo projects
   docker compose exec app node scripts/create-admin.cjs      # interactive, hidden password input
   docker compose restart app                                 # clears the content cache after seeding
   ```
4. Sign in at `https://dccodee.com/admin/login` and work through the launch
   checklist in the README.

## 7. Email (Namecheap Private Email)

Set in `app.env`:

```
SMTP_HOST=mail.privateemail.com
SMTP_PORT=587
SMTP_SECURE=false        # STARTTLS
SMTP_USER=info@dccodee.com
SMTP_PASSWORD=<mailbox password>
SMTP_FROM="DC CODE <info@dccodee.com>"
CONTACT_EMAIL=info@dccodee.com
```

Hetzner blocks outbound ports **25 and 465** on new cloud accounts, so use port
**587**. Namecheap requires SMTP to be enabled for third-party apps in the
Private Email settings. Contact messages are always stored in MongoDB first;
the email is sent afterwards and its status (sent / failed / disabled) is shown
on each message, with a "resend" button. If SMTP is unavailable the site keeps
working and messages remain in **Contact messages**. Use **Settings → Contact &
email → Test SMTP connection** to verify.

## 8. Backups and restore

`/etc/cron.d/dccode-backup` runs `deploy/scripts/backup.sh` daily at 03:30:
`mongodump` (backup user, gzip archive) + a tarball of `uploads/`, SHA-256
checksums, 14-day local retention (`RETENTION_DAYS`).

Copy backups off the server: set `BACKUP_RSYNC_TARGET` (any SSH host you
control), or download `/srv/dccode/backups` regularly. A backup that only lives
on the same server does not protect against losing the server.

Restore (asks for confirmation):

```bash
cd /srv/dccode/app
bash deploy/scripts/restore.sh 20261127T033000Z          # db + media
ONLY=db bash deploy/scripts/restore.sh 20261127T033000Z  # db only
```

## 9. Operations

```bash
cd /srv/dccode/app
docker compose ps
docker compose logs -f app
docker compose exec app node scripts/create-admin.cjs --reset-password
APP_TAG=sha-1a2b3c4 bash deploy/scripts/deploy.sh   # manual deploy / rollback
curl -s https://dccodee.com/api/health?strict=1      # app + database health
```

Uploads, MongoDB data and certificates are host directories, so rebuilding or
recreating containers never loses data.
