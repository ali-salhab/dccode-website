#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Obtains the first Let's Encrypt certificate (webroot) for DOMAIN and
# www.DOMAIN. Nginx needs a certificate to start, so a temporary self-signed
# one is created first and replaced. Run from the app directory:
#   DOMAIN=dccodee.com EMAIL=info@dccodee.com bash deploy/scripts/init-letsencrypt.sh
# Set STAGING=1 to test against the Let's Encrypt staging environment.
# ---------------------------------------------------------------------------
set -euo pipefail

DOMAIN="${DOMAIN:?DOMAIN is required}"
EMAIL="${EMAIL:?EMAIL is required}"
DATA_ROOT="${DATA_ROOT:-/srv/dccode}"
CONF="$DATA_ROOT/certbot/conf"
LIVE="$CONF/live/$DOMAIN"

mkdir -p "$DATA_ROOT/certbot/www" "$LIVE"

if [ ! -f "$LIVE/fullchain.pem" ]; then
  echo "==> Creating a temporary self-signed certificate"
  docker run --rm -v "$CONF:/etc/letsencrypt" --entrypoint openssl certbot/certbot \
    req -x509 -nodes -newkey rsa:2048 -days 1 \
    -keyout "/etc/letsencrypt/live/$DOMAIN/privkey.pem" \
    -out "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" \
    -subj "/CN=localhost"
fi

echo "==> Starting nginx"
# Recreate it: a container stuck in a restart loop (no certificate yet) may
# otherwise only retry after a long back-off.
docker compose up -d --no-deps --force-recreate nginx

# The temporary certificate must stay until nginx has loaded it; the pid file
# is written only after the configuration (and certificates) are read.
echo "==> Waiting for nginx"
for i in $(seq 1 30); do
  if docker compose exec -T nginx sh -c 'test -s /run/nginx.pid || test -s /var/run/nginx.pid' 2>/dev/null; then
    break
  fi
  if [ "$i" = "30" ]; then
    echo "nginx did not start; recent logs:" >&2
    docker compose logs --tail=50 nginx >&2
    exit 1
  fi
  sleep 1
done

echo "==> Removing the temporary certificate"
rm -rf "$CONF/live/$DOMAIN" "$CONF/archive/$DOMAIN" "$CONF/renewal/$DOMAIN.conf"

STAGING_ARG=""
if [ "${STAGING:-0}" = "1" ]; then STAGING_ARG="--staging"; fi

echo "==> Requesting the Let's Encrypt certificate"
docker compose run --rm --entrypoint certbot certbot certonly --webroot -w /var/www/certbot \
  $STAGING_ARG --email "$EMAIL" --agree-tos --no-eff-email --rsa-key-size 4096 \
  -d "$DOMAIN" -d "www.$DOMAIN"

echo "==> Reloading nginx"
docker compose exec -T nginx nginx -s reload
echo "HTTPS is ready for https://$DOMAIN"
