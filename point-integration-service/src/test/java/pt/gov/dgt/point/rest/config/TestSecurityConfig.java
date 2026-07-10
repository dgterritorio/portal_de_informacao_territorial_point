package pt.gov.dgt.point.rest.config;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.SecurityFilterChain;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Test security configuration for @WebMvcTest tests.
 * Provides a simplified security configuration that works with Spring Security Test's
 * .with(jwt()) post-processor without requiring external Keycloak connection.
 *
 * This configuration:
 * - Permits all requests at the filter chain level (no URL-based authorization)
 * - Enables method security for @PreAuthorize annotations
 * - Provides a mock JwtDecoder to satisfy OAuth2 resource server requirements
 *
 * The .with(jwt().authorities(...)) in tests sets up the SecurityContext directly,
 * and @PreAuthorize annotations are checked by Spring AOP after the filter chain.
 */
@TestConfiguration
@EnableMethodSecurity
public class TestSecurityConfig {

    /**
     * Provides a mock JwtDecoder for tests.
     * This decoder creates a valid JWT from the token string without external validation.
     */
    @Bean
    @Primary
    public JwtDecoder jwtDecoder() {
        return token -> {
            Map<String, Object> headers = new HashMap<>();
            headers.put("alg", "RS256");
            headers.put("typ", "JWT");

            Map<String, Object> claims = new HashMap<>();
            claims.put("sub", "test-user");
            claims.put("preferred_username", "test-user");
            claims.put("iss", "http://localhost:8180/realms/point-frontend");
            claims.put("iat", Instant.now());
            claims.put("exp", Instant.now().plusSeconds(3600));

            // Add realm_access with roles for Keycloak compatibility
            Map<String, Object> realmAccess = new HashMap<>();
            realmAccess.put("roles", List.of("USER"));
            claims.put("realm_access", realmAccess);

            return Jwt.withTokenValue(token)
                    .headers(h -> h.putAll(headers))
                    .claims(c -> c.putAll(claims))
                    .build();
        };
    }

    /**
     * Simplified security filter chain for tests.
     * Permits all requests at the filter chain level.
     * Method-level security (@PreAuthorize) is still enforced by Spring AOP.
     *
     * This approach works well with Spring Security Test's .with(jwt()) because:
     * 1. The jwt() post-processor sets up authentication in SecurityContext
     * 2. No oauth2ResourceServer filter interferes with the pre-set authentication
     * 3. @PreAuthorize annotations are checked after the filter chain
     */
    @Bean
    @Primary
    @Order(1)
    public SecurityFilterChain testSecurityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                );

        return http.build();
    }
}

