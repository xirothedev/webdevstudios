# Base stage with Bun
FROM oven/bun:1.5.0-alpine AS base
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

# Production runner stage — prod-only install, scripts skipped
FROM base AS runner
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

COPY package.json bun.lock ./
COPY apps/web/package.json ./apps/web/
COPY apps/api/package.json ./apps/api/
COPY infra/package.json ./infra/

ENV CI=true
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --production --ignore-scripts --linker isolated

COPY --from=builder --chown=nestjs:nodejs /app/apps/api/dist ./apps/api/dist
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/src/prisma ./apps/api/src/prisma
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/migrations ./apps/api/migrations
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/node_modules ./apps/api/node_modules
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
