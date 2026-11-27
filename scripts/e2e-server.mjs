#!/usr/bin/env node
/**
 * Boots an isolated environment for Playwright: in-memory MongoDB, seeded
 * content, an admin account and `next start` (requires `pnpm build` first).
 * Set E2E_DEV=1 to use `next dev` instead.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { MongoMemoryServer } from "mongodb-memory-server";

const require = createRequire(import.meta.url);
const port = process.env.E2E_PORT ?? "3100";
const mongo = await MongoMemoryServer.create();
const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), "dccode-e2e-uploads-"));

const env = {
  ...process.env,
  NODE_ENV: process.env.E2E_DEV ? "development" : "production",
  MONGODB_URI: `${mongo.getUri()}dccode-e2e`,
  AUTH_SECRET: "e2e-secret-e2e-secret-e2e-secret-e2e-1234",
  SITE_URL: `http://localhost:${port}`,
  COOKIE_SECURE: "false",
  UPLOAD_DIR: uploadDir,
  IMAGE_AVIF_ENABLED: "false",
  DISABLE_BACKGROUND_JOBS: "true",
  SMTP_HOST: "",
};

// Asynchronous on purpose: a blocking spawnSync would stop this process from
// draining the in-memory mongod output pipe and deadlock the database.
const run = (script, extraEnv = {}) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--conditions=react-server", "--import", "tsx", script], {
      env: { ...env, NODE_ENV: "development", ...extraEnv },
      stdio: "inherit",
    });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${script} exited with ${code}`))));
  });

await run("scripts/seed.ts");
await run("scripts/create-admin.ts", {
  ADMIN_EMAIL: process.env.E2E_ADMIN_EMAIL ?? "e2e-admin@example.com",
  ADMIN_NAME: "E2E Admin",
  ADMIN_PASSWORD: process.env.E2E_ADMIN_PASSWORD ?? "E2e-Password-2026",
});

const nextBin = require.resolve("next/dist/bin/next");
const app = spawn(process.execPath, [nextBin, process.env.E2E_DEV ? "dev" : "start", "-p", port], { env, stdio: "inherit" });

const shutdown = async () => {
  app.kill();
  await mongo.stop();
  fs.rmSync(uploadDir, { recursive: true, force: true });
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
app.on("exit", async (code) => {
  await mongo.stop();
  process.exit(code ?? 0);
});
