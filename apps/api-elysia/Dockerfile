# syntax=docker/dockerfile:1
# Build context = repo root: docker build -f apps/api-elysia/Dockerfile .
# Bun runs the TypeScript directly (no build step), so the runtime only needs
# production dependencies for this workspace plus apps/api-elysia.

FROM oven/bun:1.3.14-alpine@sha256:5acc90a93e91ff07bf72aa90a7c9f0fa189765aec90b47bdbf2152d2196383c0 AS base
WORKDIR /app

# Production dependencies only, filtered to this workspace. The lockfile lists
# every workspace, so every workspace manifest must be present for
# --frozen-lockfile even though only api-elysia's deps get installed.
FROM base AS deps
COPY package.json bun.lock ./
COPY apps/api-elysia/package.json ./apps/api-elysia/
COPY apps/web/package.json ./apps/web/
COPY apps/api/package.json ./apps/api/
COPY apps/api-axum/package.json ./apps/api-axum/
COPY apps/api-effect/package.json ./apps/api-effect/
COPY apps/web-vue/package.json ./apps/web-vue/
COPY infra/package.json ./infra/

RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --production --ignore-scripts --filter api-elysia

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=4000

COPY --from=deps --chown=bun:bun /app/node_modules ./node_modules
COPY --from=deps --chown=bun:bun /app/apps/api-elysia/node_modules ./apps/api-elysia/node_modules
COPY --from=deps --chown=bun:bun /app/package.json ./package.json
COPY --chown=bun:bun apps/api-elysia/package.json ./apps/api-elysia/package.json
COPY --chown=bun:bun apps/api-elysia/src ./apps/api-elysia/src

USER bun

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD bun -e 'fetch("http://127.0.0.1:" + (process.env.PORT || 4000) + "/v1/ping").then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))'

CMD ["bun", "apps/api-elysia/src/index.ts"]
