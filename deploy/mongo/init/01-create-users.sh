#!/bin/bash
# Runs once, on the first start with an empty data directory.
# Creates a least-privilege application user (readWrite on the app database
# only) and a backup user. The root account is never used by the application.
#
# The official mongo entrypoint *sources* non-executable .sh files and provides
# the "mongo" command array; a fallback is defined in case the file is executed.
if ! declare -p mongo >/dev/null 2>&1; then
  mongo=(mongosh --host 127.0.0.1 --port 27017 --quiet
    --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin)
fi

"${mongo[@]}" admin <<'EOF'
const dbName = process.env.MONGO_INITDB_DATABASE || "dccode";
const appDb = db.getSiblingDB(dbName);
if (!appDb.getUser(process.env.MONGO_APP_USERNAME)) {
  appDb.createUser({
    user: process.env.MONGO_APP_USERNAME,
    pwd: process.env.MONGO_APP_PASSWORD,
    roles: [{ role: "readWrite", db: dbName }],
  });
  print(`created application user ${process.env.MONGO_APP_USERNAME} on ${dbName}`);
}
const adminDb = db.getSiblingDB("admin");
if (!adminDb.getUser(process.env.MONGO_BACKUP_USERNAME)) {
  adminDb.createUser({
    user: process.env.MONGO_BACKUP_USERNAME,
    pwd: process.env.MONGO_BACKUP_PASSWORD,
    roles: [{ role: "backup", db: "admin" }, { role: "restore", db: "admin" }],
  });
  print(`created backup user ${process.env.MONGO_BACKUP_USERNAME}`);
}
EOF
