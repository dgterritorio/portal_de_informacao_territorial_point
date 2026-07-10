# Multi-stage Dockerfile for PoInT Auth Server
# Stage 1: Build custom Keycloak providers
# Stage 2: Create final Keycloak image with providers and themes

# ============================================================================
# Stage 1: Builder - Build custom providers with Maven
# ============================================================================
FROM maven:3.9-eclipse-temurin-21-alpine AS builder

WORKDIR /build

# Copy provider source code
COPY providers/autenticacao-gov-provider /build/autenticacao-gov-provider
COPY providers/keycloak-pii-data-encryption-provider /build/keycloak-pii-data-encryption-provider

# Build the Autenticação.Gov provider
WORKDIR /build/autenticacao-gov-provider
RUN mvn clean package -DskipTests -q
# Verify JAR was created
RUN ls -lh target/*.jar


# Build the PII Data Encryption provider
WORKDIR /build/keycloak-pii-data-encryption-provider
RUN mvn clean package -DskipTests -q
# Verify JAR was created
RUN ls -lh target/*.jar

# ============================================================================
# Stage 2: Runtime - Keycloak with custom providers and themes
# ============================================================================
FROM quay.io/keycloak/keycloak:26.5

# Metadata
LABEL maintainer="PoInT Team"
LABEL description="Custom Keycloak server with Autenticação.Gov provider and PoInT themes"
LABEL version="1.0.0"

# Copy custom providers from builder stage
COPY --from=builder /build/keycloak-pii-data-encryption-provider/target/*.jar /opt/keycloak/providers/
COPY --from=builder /build/autenticacao-gov-provider/target/*.jar /opt/keycloak/providers/

# Copy custom themes
COPY themes/point /opt/keycloak/themes/point

# Copy realm templates (optional, for reference)
# COPY realm-templates /opt/keycloak/realm-templates

# Set permissions
USER root
RUN chown -R keycloak:keycloak /opt/keycloak/providers && \
    chown -R keycloak:keycloak /opt/keycloak/themes/point && \
    chmod 644 /opt/keycloak/providers/*.jar

USER keycloak

# Build Keycloak with providers
RUN /opt/keycloak/bin/kc.sh build --db=postgres --features="declarative-ui" --spi-user-provider=jpa-encrypted

# Health check
HEALTHCHECK --interval=30s --timeout=10s --retries=5 --start-period=60s \
    CMD ["/bin/sh", "-c", "exec 3<>/dev/tcp/localhost/8080 || exit 1"]

# Default command
ENTRYPOINT ["/opt/keycloak/bin/kc.sh"]

CMD ["start", "--optimized"]