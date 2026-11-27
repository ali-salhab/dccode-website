#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Restores a backup created by backup.sh.
#   bash deploy/scripts/restore.sh 20261127T033000Z            # database + media
#   ONLY=db bash deploy/scripts/restore.sh 20261127T033000Z    # database only
#   ONLY=media bash deploy/scripts/restore.sh 20261127T033000Z # media only
# The current data is overwritten. Take a fresh backup first if unsure.
# ---------------------------------------------------------------------------
set -euo pipefail

TS="${1:?usage: restore.sh <timestamp>}"
APP_DIR="${APP_DIR:-/srv/dccode/app}"
DATA_ROOT="${DATA_ROOT:-/srv/dccode}"
BACKUP_DIR="${BACKUP_DIR:-$DATA_ROOT/backups}"
ONLY="${ONLY:-all}"

cd "$BACKUP_DIR"
if [ -f "checksums-$TS.sha256" ]; then sha256sum -c "checksums-$TS.sha256"; fi
cd "$APP_DIR"

read -r -p "This overwrites current data with backup $TS. Type 'restore' to continue: " answer
[ "$answer" = "restore" ] || { echo "aborted"; exit 1; }

if [ "$ONLY" = "all" ] || [ "$ONLY" = "db" ]; then
  echo "==> Restoring MongoDB"
  docker compose exec -T mongodb sh -c \
    'exec mongorestore --quiet --username "$MONGO_BACKUP_USERNAME" --password "$MONGO_BACKUP_PASSWORD" \
       --authenticationDatabase admin --nsInclude "$MONGO_INITDB_DATABASE.*" --drop --archive --gzip' \
    < "$BACKUP_DIR/mongo-$TS.archive.gz"
fi

if [ "$ONLY" = "all" ] || [ "$ONLY" = "media" ]; then
  echo "==> Restoring uploads"
  tmp="$(mktemp -d)"
  tar -C "$tmp" -xzf "$BACKUP_DIR/uploads-$TS.tar.gz"
  rsync -a --delete "$tmp/uploads/" "$DATA_ROOT/uploads/"
  rm -rf "$tmp"
  chown -R 1001:1001 "$DATA_ROOT/uploads"
fi

echo "==> Restarting the app (clears the content cache)"
docker compose restart app
echo "Restore of $TS complete."
