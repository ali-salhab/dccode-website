#!/usr/bin/env node
/**
 * Local development database without Docker: runs a real MongoDB binary
 * (downloaded once by mongodb-memory-server) with data persisted in
 * ~/.dccode-dev/mongo (outside the project, so file locks never interfere with
 * `next build` tracing). Production uses the official mongo Docker image instead.
 *
 *   pnpm db:dev     → mongodb://127.0.0.1:27018/dccode
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";

const dbPath = process.env.DEV_DB_PATH ?? path.join(os.homedir(), ".dccode-dev", "mongo");
fs.mkdirSync(dbPath, { recursive: true });
const port = Number(process.env.DEV_DB_PORT ?? 27018);

const server = await MongoMemoryServer.create({
  instance: { port, dbPath, storageEngine: "wiredTiger", dbName: "dccode" },
});
console.log(`[dev-db] MongoDB running at ${server.getUri()}dccode (data: ${dbPath})`);
console.log("[dev-db] Press Ctrl+C to stop.");

const stop = async () => {
  await server.stop({ doCleanup: false, force: false });
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
