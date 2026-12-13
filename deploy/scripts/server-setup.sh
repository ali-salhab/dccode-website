#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# One-time preparation of a fresh Ubuntu 24.04 LTS Hetzner Cloud server.
# Run as root:  bash server-setup.sh
# Safe to re-run.
# ---------------------------------------------------------------------------
set -euo pipefail

DATA_ROOT="${DATA_ROOT:-/srv/dccode}"
DEPLOY_USER="${DEPLOY_USER:-deploy}"

echo "==> System updates"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get upgrade -y
apt-get install -y ca-certificates curl gnupg ufw fail2ban unattended-upgrades rsync

echo "==> Automatic security updates"
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "==> Docker Engine + Compose plugin (official repository)"
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

echo "==> Firewall: SSH, HTTP, HTTPS only (MongoDB is never exposed)"
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
# Note: Docker-published ports bypass UFW; only Nginx (80/443) publishes ports in docker-compose.yml.

echo "==> fail2ban for SSH"
systemctl enable --now fail2ban

echo "==> Deploy user"
if ! id "$DEPLOY_USER" >/dev/null 2>&1; then
  adduser --disabled-password --gecos "" "$DEPLOY_USER"
fi
usermod -aG docker "$DEPLOY_USER"
mkdir -p "/home/$DEPLOY_USER/.ssh"
chmod 700 "/home/$DEPLOY_USER/.ssh"
touch "/home/$DEPLOY_USER/.ssh/authorized_keys"
chmod 600 "/home/$DEPLOY_USER/.ssh/authorized_keys"
chown -R "$DEPLOY_USER:$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh"

echo "==> Persistent data directories under $DATA_ROOT"
mkdir -p "$DATA_ROOT"/{app,mongo/data,mongo/configdb,uploads,backups,certbot/www,certbot/conf}
# The app container runs as uid/gid 1001 and must be able to write uploads;
# Nginx (uid 101) must be able to read them (they are public images anyway).
chown -R 1001:1001 "$DATA_ROOT/uploads"
chmod 755 "$DATA_ROOT/uploads"
chmod 700 "$DATA_ROOT/backups"
chown -R "$DEPLOY_USER:$DEPLOY_USER" "$DATA_ROOT/app"

echo "==> Daily backups at 03:30 (server time)"
cat > /etc/cron.d/dccode-backup <<CRON
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
30 3 * * * root APP_DIR=$DATA_ROOT/app DATA_ROOT=$DATA_ROOT bash $DATA_ROOT/app/deploy/scripts/backup.sh >> /var/log/dccode-backup.log 2>&1
CRON
chmod 644 /etc/cron.d/dccode-backup

echo
echo "Done. Next steps:"
echo "  1. Add the deploy SSH public key to /home/$DEPLOY_USER/.ssh/authorized_keys"
echo "  2. Copy docker-compose.yml, deploy/ and .env to $DATA_ROOT/app (the GitHub workflow does this)"
echo "  3. Run deploy/scripts/init-letsencrypt.sh once DNS points to this server"
