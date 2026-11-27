import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * Extra hosts allowed to invoke Server Actions (comma separated, host[:port]).
 * Behind Nginx the public host is forwarded via X-Forwarded-Host, so this is
 * normally empty. It exists for tunnels or unusual proxy setups.
 */
const extraActionOrigins = (process.env.SERVER_ACTIONS_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const EXCLUDED_FROM_TRACE = ["storage/**", "seed/**", "dist-scripts/**", "tests/**", "e2e/**", "playwright-report/**", "test-results/**", "deploy/**"];

// Sharp loads libvips from platform packages (@img/sharp-libvips-*) that file tracing cannot see.
const SHARP_NATIVE = ["node_modules/@img/**/*", "node_modules/.pnpm/@img+*/**/*"];

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  // Runtime data (local MongoDB, uploads), seed photos and tests are never part of the server bundle.
  outputFileTracingIncludes: {
    "*": SHARP_NATIVE,
    "/**": SHARP_NATIVE,
  },
  outputFileTracingExcludes: {
    "*": EXCLUDED_FROM_TRACE,
    "/**": EXCLUDED_FROM_TRACE,
  },
  poweredByHeader: false,
  reactStrictMode: true,
  compress: true,
  // Native / heavy server packages are loaded from node_modules at runtime.
  serverExternalPackages: ["sharp", "@node-rs/argon2", "mongoose", "nodemailer"],
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
      allowedOrigins: extraActionOrigins,
    },
    optimizePackageImports: ["lucide-react"],
  },
  images: {
    // Public media is pre-optimised by our Sharp pipeline (WebP/AVIF variants),
    // so Next's on-demand optimiser is not needed for uploads.
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
