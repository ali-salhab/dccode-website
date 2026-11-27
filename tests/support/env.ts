import os from "node:os";
import path from "node:path";

// Test environment: a temporary upload directory and the in-memory MongoDB
// started by tests/support/mongo.ts (URI passed through the environment).
Object.assign(process.env, {
  AUTH_SECRET: "test-secret-test-secret-test-secret-1234",
  UPLOAD_DIR: path.join(os.tmpdir(), "dccode-test-uploads"),
  IMAGE_AVIF_ENABLED: "false",
  SMTP_HOST: "",
});
if (!process.env.MONGODB_URI) process.env.MONGODB_URI = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:1/unused";
