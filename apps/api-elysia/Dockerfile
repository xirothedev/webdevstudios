# syntax=docker/dockerfile:1
FROM oven/bun:1.5.0-alpine AS builder
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api-elysia/package.json ./apps/api-elysia/
COPY apps/web/package.json ./apps/web/
COPY apps/api/package.json ./apps/api/
COPY apps/api-axum/package.json ./apps/api-axum/
COPY apps/api-effect/package.json ./apps/api-effect/
COPY apps/web-vue/package.json ./apps/web-vue/
COPY infra/package.json ./infra/
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --ignore-scripts
COPY apps/api-elysia ./apps/api-elysia
WORKDIR /app/apps/api-elysia
RUN bun build --compile --trim --minify --sourcemap=external \
      --outfile=/out/api-elysia src/index.ts
FROM alpine:3.20 AS runner
RUN apk add --no-cache libstdc++ \
    && addgroup -S app && adduser -S -G app app
COPY --from=builder --chown=app:app /out/api-elysia /usr/local/bin/api-elysia
ENV NODE_ENV=production \
    PORT=4000
EXPOSE 4000
USER app
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:4000/v1/ping || exit 1
CMD ["api-elysia"]
