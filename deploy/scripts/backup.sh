#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Daily backup of MongoDB (mongodump archive) and uploaded media.
# Installed as /etc/cron.d/dccode-backup by server-setup.sh.
#
#   RETENTION_DAYS   how many days of local backups to keep (default 14)
#   BACKUP_RSYNC_TARGET  optional off-site copy, e.g. user@backup-host:/backups/dccode
# ---------------------------------------------------------------------------
set -euo pipefail

APP_DIR="${APP_DIR:-/srv/dccode/app}"
DATA_ROOT="${DATA_ROOT:-/srv/dccode}"
BACKUP_DIR="${BACKUP_DIR:-$DATA_ROOT/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TS="$(date -u +%Y%m%dT%H%M%SZ)"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
cd "$APP_DIR"

echo "[$(date -Is)] backup $TS started"

# 1) Database: consistent logical dump using the dedicated backup user.
docker compose exec -T mongodb sh -c \
  'exec mongodump --quiet --username "$MONGO_BACKUP_USERNAME" --password "$MONGO_BACKUP_PASSWORD" \
     --authenticationDatabase admin --db "$MONGO_INITDB_DATABASE" --archive --gzip' \
  > "$BACKUP_DIR/mongo-$TS.archive.gz.partial"
mv "$BACKUP_DIR/mongo-$TS.archive.gz.partial" "$BACKUP_DIR/mongo-$TS.archive.gz"

# 2) Media: processed images (original uploads are not kept by design).
tar -C "$DATA_ROOT" -czf "$BACKUP_DIR/uploads-$TS.tar.gz.partial" uploads
mv "$BACKUP_DIR/uploads-$TS.tar.gz.partial" "$BACKUP_DIR/uploads-$TS.tar.gz"

(cd "$BACKUP_DIR" && sha256sum "mongo-$TS.archive.gz" "uploads-$TS.tar.gz" > "checksums-$TS.sha256")

# 3) Rotation
find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'mongo-*.archive.gz' -o -name 'uploads-*.tar.gz' -o -name 'checksums-*.sha256' \) \
  -mtime +"$RETENTION_DAYS" -delete

# 4) Optional off-site copy (strongly recommended: a server-local backup does not survive server loss).
if [ -n "${BACKUP_RSYNC_TARGET:-}" ]; then
  rsync -az --delete-after "$BACKUP_DIR/" "$BACKUP_RSYNC_TARGET/"
fi

echo "[$(date -Is)] backup $TS finished ($(du -sh "$BACKUP_DIR" | cut -f1) total)"
