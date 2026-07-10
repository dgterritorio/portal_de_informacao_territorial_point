# Multi-stage build for Next.js application

# Build arguments for versioning
ARG VERSION=dev
ARG BUILD_DATE
ARG VCS_REF

# Stage 1: Dependencies
FROM node:18-slim AS deps
WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies
RUN apt-get update && apt-get install -y --no-install-recommends openssl && \
    rm -rf /var/lib/apt/lists/* && \
    npm install --frozen-lockfile

# Stage 2: Builder
FROM node:18-slim AS builder
WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application files
COPY . .

# Set environment variables for build
# Note: When using nginx reverse proxy, baseURL should NOT include /api
# because API paths in the code already include /api prefix
ARG NEXT_PUBLIC_API_BASE_URL=https://localhost
ARG NEXT_PUBLIC_USE_KEYCLOAK=false
ARG NEXT_PUBLIC_KEYCLOAK_URL=https://localhost/auth
ARG NEXT_PUBLIC_KEYCLOAK_REALM=point-backoffice
ARG NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=point-backoffice
ARG NEXT_PUBLIC_BASE_PATH=/backoffice

ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_USE_KEYCLOAK=$NEXT_PUBLIC_USE_KEYCLOAK
ENV NEXT_PUBLIC_KEYCLOAK_URL=$NEXT_PUBLIC_KEYCLOAK_URL
ENV NEXT_PUBLIC_KEYCLOAK_REALM=$NEXT_PUBLIC_KEYCLOAK_REALM
ENV NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=$NEXT_PUBLIC_KEYCLOAK_CLIENT_ID
ENV NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH
ENV NEXT_TELEMETRY_DISABLED=1

# Build the application
RUN npm run build

# Stage 3: Runner
FROM node:18-slim AS runner

# Build arguments for versioning (re-declare for this stage)
ARG VERSION=dev
ARG BUILD_DATE
ARG VCS_REF

# Labels for image metadata (OCI standard)
LABEL org.opencontainers.image.title="PoInT Backoffice"
LABEL org.opencontainers.image.description="Next.js Backoffice Application for PoInT Platform"
LABEL org.opencontainers.image.version="${VERSION}"
LABEL org.opencontainers.image.created="${BUILD_DATE}"
LABEL org.opencontainers.image.revision="${VCS_REF}"
LABEL org.opencontainers.image.vendor="Direção-Geral do Território"
LABEL org.opencontainers.image.source="https://github.com/integramindpt/point"

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Create a non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy necessary files from builder
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copy public folder (contains silent-check-sso.html for Keycloak)
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Copy VERSION file
COPY VERSION /app/VERSION

# Set version as environment variable
ENV BACKOFFICE_VERSION=${VERSION}

# When using basePath (e.g., /backoffice), Next.js expects static files at /backoffice/_next/static
# The standalone server.js handles routing but static files need to be at the basePath location
# We copy the .next folder to the basePath location so static files are accessible
ARG NEXT_PUBLIC_BASE_PATH=/backoffice
RUN if [ -n "$NEXT_PUBLIC_BASE_PATH" ] && [ "$NEXT_PUBLIC_BASE_PATH" != "" ]; then \
      mkdir -p ".${NEXT_PUBLIC_BASE_PATH}/_next" && \
      cp -r /app/.next/static ".${NEXT_PUBLIC_BASE_PATH}/_next/static"; \
    fi

# Set ownership
RUN chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3001

ENV PORT=3001
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]

