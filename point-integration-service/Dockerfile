# Build stage
FROM maven:3.9-eclipse-temurin-21 AS build

# Build arguments for versioning
ARG VERSION=dev
ARG BUILD_DATE
ARG VCS_REF

WORKDIR /app

# Copy pom.xml and download dependencies
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy source code and build
COPY src ./src
RUN mvn clean package -DskipTests

# Runtime stage
FROM eclipse-temurin:21-jre-alpine

# Build arguments for versioning (re-declare for this stage)
ARG VERSION=dev
ARG BUILD_DATE
ARG VCS_REF

# Labels for image metadata (OCI standard)
LABEL org.opencontainers.image.title="PoInT Integration Service"
LABEL org.opencontainers.image.description="Spring Boot Integration Service for PoInT Platform"
LABEL org.opencontainers.image.version="${VERSION}"
LABEL org.opencontainers.image.created="${BUILD_DATE}"
LABEL org.opencontainers.image.revision="${VCS_REF}"
LABEL org.opencontainers.image.vendor="Direção-Geral do Território"
LABEL org.opencontainers.image.source="https://github.com/integramindpt/point"

WORKDIR /app

# Create GeoIP directory
RUN mkdir -p /opt/geoip

# Copy the built jar from build stage
COPY --from=build /app/target/*.jar app.jar

# Copy VERSION file
COPY VERSION /app/VERSION

# Copy GeoLite2 database (if exists, otherwise will be mounted as volume)
COPY GeoLite2-City.mmdb /opt/geoip/GeoLite2-City.mmdb

# Set version as environment variable
ENV SERVICE_VERSION=${VERSION}

# Expose port
EXPOSE 8081

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8081/actuator/health || exit 1

# Run the application
ENTRYPOINT ["java", "-jar", "app.jar"]

