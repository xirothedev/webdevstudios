# Base stage with Bun
# Digest-pinned oven/bun:1.5.0-alpine (matches packageManager in package.json).
FROM oven/bun:1.5.0-alpine@sha256:7e147893b5d516a55e86dddb9e2613c9ff255533f43d88ae870f5fc86e897645 AS base
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Dependencies stage — invalidated only by lockfile/workspace manifests
FROM base AS deps
COPY package.json bun.lock ./
COPY apps/web/package.json ./apps/web/
COPY apps/api/package.json ./apps/api/
COPY infra/package.json ./infra/

ENV CI=true
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --ignore-scripts --linker isolated

# Builder stage
FROM base AS builder
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY . .

# Build the API (contract.json and contract.d.ts are committed and copied by nest build)
WORKDIR /app/apps/api
RUN bun run build
WORKDIR /app

# Production runner stage — prod-only install, scripts skipped; no Prisma CLI needed
FROM base AS runner
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

COPY package.json bun.lock ./
COPY apps/web/package.json ./apps/web/
COPY apps/api/package.json ./apps/api/
COPY infra/package.json ./infra/

ENV CI=true
# --filter . includes the root workspace, which owns the Prisma 8 ORM and dotenv deps.
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --production --ignore-scripts --linker isolated --filter api --filter .

# Prisma 8 contract.json/dist assets are committed and built into dist; src/prisma
# and migrations stay for CLI maintenance, while the rest of src is dead weight.
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/dist ./apps/api/dist
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/src/prisma ./apps/api/src/prisma
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/migrations ./apps/api/migrations
COPY --from=builder --chown=nestjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/package.json ./apps/api/package.json

# Runtime tsconfig: aliases must resolve into dist so bun loads ONE copy of each
# class. Mapping @/* to ./src/* instead makes Nest register a class from dist
# while services inject the same-named class loaded from src — DI token mismatch.
RUN printf '%s\n' \
  '{' \
  '  "compilerOptions": {' \
  '    "baseUrl": ".", ' \
  '    "paths": { ' \
  '      "@/*": ["./dist/*"] ' \
  '    }' \
  '  }' \
  '}' > apps/api/tsconfig.json

# Writable dir for winston file transports: LOG_DIR defaults to ./logs,
# resolved against the container workdir /app
RUN mkdir -p logs && chown nestjs:nodejs logs

USER nestjs

EXPOSE 4000

ENV PORT=4000

# No /health route exists; a TCP connect proves the Nest HTTP server is up.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD bun -e 'import net from "node:net"; const s = net.connect(process.env.PORT || 4000, "127.0.0.1", () => { s.end(); process.exit(0) }); s.on("error", () => process.exit(1))'

CMD ["bun", "apps/api/dist/main.js"]
