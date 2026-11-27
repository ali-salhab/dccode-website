# syntax=docker/dockerfile:1.7
# ---------------------------------------------------------------------------
# DC CODE website — production image (Next.js standalone, non-root, Alpine)
# ---------------------------------------------------------------------------
ARG NODE_IMAGE=node:24-alpine

FROM ${NODE_IMAGE} AS base
RUN apk add --no-cache libc6-compat
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

# 1) Dependencies (hoisted layout so the standalone output resolves packages simply)
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --config.node-linker=hoisted

# 2) Build. No database or secrets are needed: every page renders at request time.
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build && pnpm build:scripts

# 3) Runtime
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    UPLOAD_DIR=/app/uploads \
    SEED_IMAGE_DIR=/app/seed/images

RUN apk add --no-cache tini \
 && addgroup -S -g 1001 nodejs \
 && adduser -S -u 1001 -G nodejs nextjs \
 && mkdir -p /app/uploads \
 && chown nextjs:nodejs /app/uploads

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
# Maintenance scripts (bundled): node scripts/create-admin.cjs, node scripts/seed.cjs
COPY --from=builder --chown=nextjs:nodejs /app/dist-scripts ./scripts
COPY --from=builder --chown=nextjs:nodejs /app/seed ./seed

USER nextjs
EXPOSE 3000
# Uploads live on a host volume mounted here; never inside the image.
VOLUME ["/app/uploads"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "server.js"]
