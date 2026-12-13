#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Pulls a released image and restarts the app with zero data loss.
# Called by the GitHub "Deploy" workflow over SSH, or manually:
#   APP_TAG=sha-abc1234 bash deploy/scripts/deploy.sh
# Uploads and MongoDB data live in host directories and are never touched.
# ---------------------------------------------------------------------------
set -euo pipefail

APP_DIR="${APP_DIR:-/srv/dccode/app}"
cd "$APP_DIR"

if [ -n "${APP_TAG:-}" ]; then
  # Persist the deployed tag so restarts and rollbacks are explicit.
  if grep -q '^APP_TAG=' .env; then
    sed -i "s/^APP_TAG=.*/APP_TAG=${APP_TAG}/" .env
  else
    echo "APP_TAG=${APP_TAG}" >> .env
  fi
fi

echo "==> Pulling images"
docker compose pull app nginx mongodb certbot

echo "==> Starting services"
docker compose up -d --remove-orphans

echo "==> Waiting for the app to become healthy"
for i in $(seq 1 30); do
  status="$(docker inspect --format '{{.State.Health.Status}}' "$(docker compose ps -q app)" 2>/dev/null || echo starting)"
  if [ "$status" = "healthy" ]; then
    echo "app is healthy"
    break
  fi
  if [ "$i" = "30" ]; then
    echo "app did not become healthy; recent logs:" >&2
    docker compose logs --tail=100 app >&2
    exit 1
  fi
  sleep 5
done

# "up -d" does not recreate an unchanged nginx container, so re-render the
# templates and reload; a broken configuration is rejected by "nginx -t".
echo "==> Reloading nginx configuration"
if docker compose exec -T nginx sh -c '/docker-entrypoint.d/20-envsubst-on-templates.sh >/dev/null && nginx -t -q && nginx -s reload'; then
  echo "nginx reloaded"
else
  echo "WARNING: nginx was not reloaded (not running yet, or invalid configuration)" >&2
fi

echo "==> Cleaning up old images"
docker image prune -f >/dev/null
echo "Deployed ${APP_TAG:-current tag}"
