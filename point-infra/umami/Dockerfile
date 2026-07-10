# =============================================================================
# Umami Analytics — custom image built with BASE_PATH=/umami
# =============================================================================
# Mirrors the official umami Dockerfile (v3.0.3) exactly, adapted to clone
# from GitHub instead of using a local build context.
# BASE_PATH is a Next.js build-time ARG — cannot be set at runtime.
# =============================================================================

ARG NODE_IMAGE_VERSION=22-alpine

# --- Stage 1: install dependencies -------------------------------------------
FROM node:${NODE_IMAGE_VERSION} AS deps
RUN apk add --no-cache libc6-compat git
WORKDIR /app

ARG UMAMI_VERSION=v3.0.3
RUN git clone --depth 1 --branch ${UMAMI_VERSION} \
      https://github.com/umami-software/umami.git .

RUN npm install -g pnpm@9
RUN pnpm install --frozen-lockfile

# --- Stage 2: build ----------------------------------------------------------
FROM node:${NODE_IMAGE_VERSION} AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app .
# Use Docker-specific Next.js middleware (same override as official Dockerfile)
COPY --from=deps /app/docker/middleware.ts ./src/

ARG BASE_PATH=/umami
ENV BASE_PATH=$BASE_PATH
ENV NEXT_TELEMETRY_DISABLED=1
# Prisma needs a syntactically valid DATABASE_URL at build time (no connection made)
ENV DATABASE_URL="postgresql://user:pass@localhost:5432/dummy"

RUN npm run build-docker

# --- Stage 3: production runtime ---------------------------------------------
FROM node:${NODE_IMAGE_VERSION} AS runner
WORKDIR /app

ARG PRISMA_VERSION=6.19.0
ARG NODE_OPTIONS

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS=$NODE_OPTIONS

RUN addgroup --system --gid 1001 nodejs
RUN adduser  --system --uid 1001 nextjs
RUN set -x \
 && apk add --no-cache curl \
 && npm install -g pnpm@9

# Runtime-only script dependencies (matches official Dockerfile)
RUN pnpm add npm-run-all dotenv chalk semver \
      prisma@${PRISMA_VERSION} \
      @prisma/adapter-pg@${PRISMA_VERSION}

COPY --from=builder --chown=nextjs:nodejs /app/public    ./public
COPY --from=builder                       /app/prisma    ./prisma
COPY --from=builder                       /app/scripts   ./scripts
COPY --from=builder                       /app/generated ./generated

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/public           ./public
COPY --from=builder                       /app/prisma           ./prisma
COPY --from=builder                       /app/scripts          ./scripts
COPY --from=builder                       /app/generated        ./generated
COPY --from=builder --chown=nextjs:nodejs /app/.next/static     ./.next/static

# pnpm writes _tmp_* files to the workdir at startup — the nextjs user needs to own it
RUN chown nextjs:nodejs /app

USER nextjs

EXPOSE 3000
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

CMD ["pnpm", "start-docker"]
