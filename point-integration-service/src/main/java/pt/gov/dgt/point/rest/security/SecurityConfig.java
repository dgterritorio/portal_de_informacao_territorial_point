package pt.gov.dgt.point.rest.security;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * Security configuration for Keycloak OAuth2 authentication. Configures Spring Security with Keycloak as OAuth2 resource server.
 * <p>
 * Supports multiple Keycloak realms: - point-frontend: Public portal users (USER role) - point-backoffice: Administrative users (ADMIN, EDITOR,
 * VIEWER roles)
 * <p>
 * Note: All user management is now handled by Keycloak. Legacy authentication (JWT, UserDetailsService) has been removed.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

  private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);

  /**
   * Public endpoint path prefixes that do not require authentication. These paths are used in both authorization rules and bearer token resolution.
   */
  private static final List<String> PUBLIC_ENDPOINT_PREFIXES = List.of(
      "/api/auth/",
      "/api/ogc/",
      "/api/mapa/",           // Public MAPA search (GeoNetwork/SNIG integration)
      "/api/observatorio/",
      "/api/observatorio/indicators",
      "/api/cms/content/",
      "/api/cms/pages/",
      "/api/help-page/",
      "/api/translations",
      "/api/messages/",       // point-web i18n catalog (served by Next.js, not this service; defense-in-depth)
      "/api/dgt/navigation",
      "/api/catalog/",
      "/api/v1/rndg/facets",
      "/api/v1/rndg/inspire-themes",
      "/api/v1/rndg/entries",
      "/api/intelligence/ask",
      "/api/intelligence",
      "/api/intelligt/",      // InteliGT API explorer (auth handled server-side via OAuth)
      "/api/info-systems/",   // Public info systems menu & page data
      "/actuator/"
  );

  @Value("${keycloak.auth-server-url}")
  private String keycloakAuthServerUrl;

  @Value("${keycloak.internal-url:#{null}}")
  private String keycloakInternalUrl;

  @Value("${cors.allowed-origins}")
  private String[] allowedOrigins;

  @PostConstruct
  void validateConfig() {
    if (keycloakInternalUrl == null || keycloakInternalUrl.isEmpty()) {
      log.warn("keycloak.internal-url not configured — using fallback localhost→keycloak hostname substitution. " +
          "This may cause issues in non-standard environments.");
    }
  }

  /**
   * Configure HTTP security with Keycloak OAuth2 authentication.
   */
  @Bean
  public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
    http
        // Enable CORS at Security filter level (must be before CSRF)
        .cors(cors -> cors.configurationSource(corsConfigurationSource()))

        // Disable CSRF (not needed for stateless JWT authentication)
        .csrf(AbstractHttpConfigurer::disable)

        // Configure authorization rules
        .authorizeHttpRequests(auth -> auth
            // Allow CORS preflight requests (OPTIONS)
            .requestMatchers(request -> HttpMethod.OPTIONS.matches(request.getMethod())).permitAll()

            // Public image file serving — must be before /api/admin/** catch-all
            .requestMatchers("/api/admin/catalog/images/*/file").permitAll()

            // Admin-only endpoints (must be checked before public endpoints)
            .requestMatchers("/api/admin/**").hasAnyAuthority("ROLE_ADMIN", "ROLE_EDITOR", "ROLE_VIEWER")
            .requestMatchers("/api/drupal/admin/**").hasAnyAuthority("ROLE_ADMIN", "ROLE_EDITOR")

            // Public endpoints (no authentication required)
            // These paths must match PUBLIC_ENDPOINT_PREFIXES for consistent bearer token resolution
            .requestMatchers(
                "/api/auth/**",           // Authentication endpoints (for legacy support)
                "/api/ogc/**",            // Public OGC API proxy
                "/api/mapa/**",           // Public MAPA search (GeoNetwork/SNIG integration)
                "/api/observatorio/**",   // Public Observatório API
                "/api/cms/content/**",    // Public generic CMS content delivery
                "/api/cms/pages/**",      // Public CMS page registry (nav + by-path lookup)
                "/api/cms/settings/**",   // Public CMS settings (dropdown labels, etc.)
                "/api/help-page/**",      // Public help page content
                "/api/translations",      // Public current translation overrides (consumed by point-web at runtime)
                "/api/messages/**",       // point-web i18n catalog (served by Next.js; defense-in-depth if request reaches backend)
                "/api/dgt/navigation",    // Public DGT navigation tree
                "/api/catalog/**",        // Public Catalog API (search, labels, entries)
                "/api/v1/rndg/facets",    // Public RNDG facet summary
                "/api/v1/rndg/inspire-themes",    // Public RNDG facet summary
                "/api/v1/rndg/entries",   // Public RNDG facet summary
                "/api/intelligence/ask",  // Public semantic search (crawler-backed)
                "/api/intelligence",      // Public semantic search (crawler-backed)
                "/api/intelligt/**",      // Public InteliGT API explorer (auth handled server-side)
                "/api/info-systems/**",   // Public info systems menu & page data
                "/actuator/health",       // Health check
                "/actuator/info",         // Info endpoint
                "/actuator/prometheus",   // Prometheus metrics (for monitoring)
                "/actuator/metrics/**"    // Metrics endpoint (for monitoring)
            ).permitAll()

            // All other requests require authentication
            .anyRequest().authenticated()
        )

        // Stateless session management (no session cookies)
        .sessionManagement(session -> session
            .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
        )

        // Configure OAuth2 Resource Server with JWT (Keycloak)
        .oauth2ResourceServer(oauth2 -> oauth2
            .bearerTokenResolver(publicEndpointAwareBearerTokenResolver())
            .jwt(jwt -> jwt
                .decoder(jwtDecoder())
                .jwtAuthenticationConverter(jwtAuthenticationConverter())
            )
        );

    return http.build();
  }

  /**
   * Bearer token resolver that skips token extraction for public endpoints.
   * <p>
   * Spring Security validates any Bearer token present in a request BEFORE checking authorization rules (permitAll). This means an expired/invalid
   * Keycloak token attached to a public endpoint request would still result in 401. By returning null for public paths, the
   * BearerTokenAuthenticationFilter skips validation entirely and the permitAll() rule applies as intended.
   */
  @Bean
  public BearerTokenResolver publicEndpointAwareBearerTokenResolver() {
    DefaultBearerTokenResolver delegate = new DefaultBearerTokenResolver();
    return request -> {
      String path = request.getRequestURI();
      String method = request.getMethod();
      // Use centralized list to avoid DRY violations
      boolean isPublicEndpoint = PUBLIC_ENDPOINT_PREFIXES.stream()
          .anyMatch(prefix -> {
            String normalizedPrefix = prefix.replaceAll("/$", "");
            // Match exact path or any path that starts with prefix (for sub-paths)
            return path.equals(normalizedPrefix) || path.startsWith(normalizedPrefix + "/");
          });
      
      String authHeader = request.getHeader("Authorization");
      boolean hasBearerToken = authHeader != null && authHeader.startsWith("Bearer ");
      log.info("BearerTokenResolver: {} {} | isPublicEndpoint={} | hasBearerToken={}",
          method, path, isPublicEndpoint, hasBearerToken);
      
      if (isPublicEndpoint) {
        return null;  // Skip JWT validation for public endpoints
      }
      return delegate.resolve(request);
    };
  }

  /**
   * Configure JWT decoder to accept tokens from multiple Keycloak realms. Supports both point-frontend and point-backoffice realms.
   * <p>
   * Uses the external auth server URL for issuer validation (must match the 'iss' claim in tokens) and the internal Docker URL for fetching the JWK
   * Set (avoids routing through nginx).
   */
  @Bean
  public JwtDecoder jwtDecoder() {
    // Determine the internal Keycloak URL for JWK fetching.
    // The integration service must reach Keycloak directly (not via nginx).
    String internalUrl;
    if (keycloakInternalUrl != null && !keycloakInternalUrl.isEmpty()) {
      internalUrl = keycloakInternalUrl;
    } else {
      // Fallback for local dev (no nginx proxy)
      internalUrl = keycloakAuthServerUrl.replace("localhost:8180", "keycloak:8080");
    }

    // Strip trailing slash to avoid double-slash in constructed URIs
    String externalUrl = keycloakAuthServerUrl.replaceAll("/+$", "");
    internalUrl = internalUrl.replaceAll("/+$", "");

    // Build JWK set URIs using the internal Docker hostname
    String frontendJwkSetUri = internalUrl + "/realms/point-frontend/protocol/openid-connect/certs";
    String backofficeJwkSetUri = internalUrl + "/realms/point-backoffice/protocol/openid-connect/certs";

    // Build issuer strings using the external URL (must match the 'iss' claim in tokens)
    String frontendIssuer = externalUrl + "/realms/point-frontend";
    String backofficeIssuer = externalUrl + "/realms/point-backoffice";

    log.info("JWT multi-realm decoder configuration:");
    log.info("  Frontend  JWK URI : {}", frontendJwkSetUri);
    log.info("  Frontend  issuer  : {}", frontendIssuer);
    log.info("  Backoffice JWK URI: {}", backofficeJwkSetUri);
    log.info("  Backoffice issuer : {}", backofficeIssuer);

    // Frontend realm decoder
    NimbusJwtDecoder frontendDecoder = NimbusJwtDecoder.withJwkSetUri(frontendJwkSetUri).build();
    OAuth2TokenValidator<Jwt> frontendValidator = JwtValidators.createDefaultWithIssuer(frontendIssuer);
    frontendDecoder.setJwtValidator(frontendValidator);

    // Backoffice realm decoder
    NimbusJwtDecoder backofficeDecoder = NimbusJwtDecoder.withJwkSetUri(backofficeJwkSetUri).build();
    OAuth2TokenValidator<Jwt> backofficeValidator = JwtValidators.createDefaultWithIssuer(backofficeIssuer);
    backofficeDecoder.setJwtValidator(backofficeValidator);

    record RealmDecoder(String name, JwtDecoder decoder) {

    }
    List<RealmDecoder> decoders = List.of(
        new RealmDecoder("point-frontend", frontendDecoder),
        new RealmDecoder("point-backoffice", backofficeDecoder)
    );

    // Return a decoder that tries each realm in order, logging the real cause on failure
    return token -> {
      // Extract issuer from token without verification (for logging only)
      String tokenIssuer = extractIssuerUnchecked(token);
      log.debug("Attempting JWT decode — token issuer hint: {}", tokenIssuer);

      for (RealmDecoder rd : decoders) {
        try {
          Jwt jwt = rd.decoder().decode(token);
          log.debug("JWT successfully decoded via realm '{}'", rd.name());
          return jwt;
        } catch (JwtException e) {
          log.debug("Realm '{}' decoder rejected token: {}", rd.name(), e.getMessage());
        }
      }
      log.warn("JWT rejected by all realm decoders. Token issuer hint: {}. " +
          "Expected one of: {}, {}", tokenIssuer, frontendIssuer, backofficeIssuer);
      throw new JwtException("Unable to decode JWT token. Token issuer '" + tokenIssuer +
          "' did not match any configured realm (point-frontend or point-backoffice).");
    };
  }

  /**
   * Extract the 'iss' claim from the token without signature verification. Used only for diagnostic logging.
   */
  private String extractIssuerUnchecked(String token) {
    try {
      String[] parts = token.split("\\.");
      if (parts.length >= 2) {
        byte[] payloadBytes = java.util.Base64.getUrlDecoder().decode(parts[1]);
        String payload = new String(payloadBytes, java.nio.charset.StandardCharsets.UTF_8);
        int issStart = payload.indexOf("\"iss\":");
        if (issStart >= 0) {
          int valueStart = payload.indexOf('"', issStart + 6) + 1;
          int valueEnd = payload.indexOf('"', valueStart);
          if (valueStart > 0 && valueEnd > valueStart) {
            return payload.substring(valueStart, valueEnd);
          }
        }
      }
    } catch (Exception ignored) {
      // Non-critical — logging only
    }
    return "<unable to parse>";
  }

  /**
   * Configure JWT authentication converter to extract roles from Keycloak token. Maps Keycloak realm roles to Spring Security authorities with ROLE_
   * prefix.
   */
  @Bean
  public JwtAuthenticationConverter jwtAuthenticationConverter() {
    JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
    converter.setJwtGrantedAuthoritiesConverter(new KeycloakRoleConverter());
    return converter;
  }

  /**
   * Configure CORS at the security filter level. This ensures CORS headers are added even when requests are rejected by security. Must match the CORS
   * configuration in WebConfig for consistency.
   */
  @Bean
  public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration configuration = new CorsConfiguration();
    configuration.setAllowedOrigins(Arrays.asList(allowedOrigins));
    configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));
    configuration.setAllowedHeaders(Arrays.asList("*"));
    configuration.setExposedHeaders(Arrays.asList("Authorization"));
    configuration.setAllowCredentials(true);
    configuration.setMaxAge(3600L);

    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", configuration);
    return source;
  }
}

