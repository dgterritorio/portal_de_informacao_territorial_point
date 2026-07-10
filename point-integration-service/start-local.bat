@echo off
set INTELLIGT_API_USERNAME=point
set INTELLIGT_API_PASSWORD=CHANGE_ME
set SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/point
set SPRING_DATASOURCE_USERNAME=postgres
set SPRING_DATASOURCE_PASSWORD=changeme
set SPRING_DATA_REDIS_HOST=localhost
set SPRING_DATA_REDIS_PORT=6379
set SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI=http://localhost:9999/realms/dummy
set SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI=http://localhost:9999/realms/dummy/protocol/openid-connect/certs
set KEYCLOAK_AUTH_SERVER_URL=http://localhost:9999
set KEYCLOAK_INTERNAL_URL=http://localhost:9999
java -jar target\point-integration-service-1.0-SNAPSHOT.jar
