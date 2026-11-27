#!/usr/bin/env node
/**
 * Bundles the TypeScript maintenance scripts (seed, create-admin) into plain
 * CommonJS files that run inside the production image with `node`, resolving the
 * native/runtime packages from the Next.js standalone node_modules.
 */
import { build } from "esbuild";

await build({
  entryPoints: ["scripts/seed.ts", "scripts/create-admin.ts"],
  outdir: "dist-scripts",
  bundle: true,
  platform: "node",
  // CommonJS so the external CommonJS packages (mongoose…) load exactly as in the app.
  format: "cjs",
  target: "node22",
  outExtension: { ".js": ".cjs" },
  external: ["sharp", "mongoose", "mongodb", "@node-rs/argon2"],
  plugins: [
    {
      name: "server-only-noop",
      setup(b) {
        b.onResolve({ filter: /^server-only$/ }, () => ({ path: "server-only", namespace: "noop" }));
        b.onLoad({ filter: /.*/, namespace: "noop" }, () => ({ contents: "export {};", loader: "js" }));
      },
    },
  ],
  logLevel: "info",
});
