# Build stage
FROM node:20-slim AS builder

# Build arguments for versioning
ARG VERSION=dev
ARG BUILD_DATE
ARG VCS_REF

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN apt-get update && apt-get install -y --no-install-recommends openssl && \
    rm -rf /var/lib/apt/lists/* && \
    npm ci --legacy-peer-deps && \
    npm install --no-save @next/swc-linux-arm64-gnu 2>/dev/null || true

# Copy source code
COPY . .

# Set environment variables for build
# Note: When using nginx reverse proxy, baseURL should NOT include /api
# because API paths in the code already include /api prefix
ARG NEXT_PUBLIC_API_BASE_URL=https://localhost
ARG NEXT_PUBLIC_USE_KEYCLOAK=false
ARG NEXT_PUBLIC_KEYCLOAK_URL=https://localhost/auth
ARG NEXT_PUBLIC_KEYCLOAK_REALM=point-frontend
ARG NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=point-web

ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_USE_KEYCLOAK=$NEXT_PUBLIC_USE_KEYCLOAK
ENV NEXT_PUBLIC_KEYCLOAK_URL=$NEXT_PUBLIC_KEYCLOAK_URL
ENV NEXT_PUBLIC_KEYCLOAK_REALM=$NEXT_PUBLIC_KEYCLOAK_REALM
ENV NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=$NEXT_PUBLIC_KEYCLOAK_CLIENT_ID

# Build the application — raise Node heap limit to avoid OOM in SWC/Jest worker
RUN NODE_OPTIONS="--max-old-space-size=2048" npm run build

# Production stage
FROM node:20-slim AS runner

# Build arguments for versioning (re-declare for this stage)
ARG VERSION=dev
ARG BUILD_DATE
ARG VCS_REF

# Labels for image metadata (OCI standard)
LABEL org.opencontainers.image.title="PoInT Web Frontend"
LABEL org.opencontainers.image.description="Next.js Public Web Application for PoInT Platform"
LABEL org.opencontainers.image.version="${VERSION}"
LABEL org.opencontainers.image.created="${BUILD_DATE}"
LABEL org.opencontainers.image.revision="${VCS_REF}"
LABEL org.opencontainers.image.vendor="Direção-Geral do Território"
LABEL org.opencontainers.image.source="https://github.com/integramindpt/point"

WORKDIR /app

ENV NODE_ENV production

# Create a non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy necessary files from builder
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Copy VERSION file
COPY VERSION /app/VERSION

# Copy Docker entrypoint (patches config.json with runtime env vars)
COPY docker-entrypoint.sh /app/docker-entrypoint.sh

# Set version as environment variable
ENV WEB_VERSION=${VERSION}

# Set correct permissions
RUN chown -R nextjs:nodejs /app \
 && chmod +x /app/docker-entrypoint.sh

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["/app/docker-entrypoint.sh"]

