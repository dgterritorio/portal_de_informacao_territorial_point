package pt.gov.dgt.point.rest.security;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link SecurityConfig}, focusing on the
 * {@code publicEndpointAwareBearerTokenResolver} bean.
 * <p>
 * The resolver must return {@code null} for public endpoint paths so that
 * Spring Security skips JWT validation and the {@code permitAll()} rule
 * applies — even if a stale/expired Bearer token is present.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("SecurityConfig Tests")
class SecurityConfigTest {

    @Mock
    private HttpServletRequest request;

    private BearerTokenResolver resolver;

    @BeforeEach
    void setUp() {
        SecurityConfig config = new SecurityConfig();
        // Inject required @Value fields (not used by the resolver, but required by the class)
        ReflectionTestUtils.setField(config, "keycloakAuthServerUrl", "http://localhost:8180");
        ReflectionTestUtils.setField(config, "keycloakInternalUrl", "http://keycloak:8080");

        resolver = config.publicEndpointAwareBearerTokenResolver();
    }

    // --- /api/messages paths ---

    @Test
    @DisplayName("should return null for /api/messages/pt (public endpoint)")
    void shouldReturnNullForApiMessagesPt() {
        when(request.getRequestURI()).thenReturn("/api/messages/pt");
        when(request.getMethod()).thenReturn("GET");

        assertThat(resolver.resolve(request)).isNull();
    }

    @Test
    @DisplayName("should return null for /api/messages/en (public endpoint)")
    void shouldReturnNullForApiMessagesEn() {
        when(request.getRequestURI()).thenReturn("/api/messages/en");
        when(request.getMethod()).thenReturn("GET");

        assertThat(resolver.resolve(request)).isNull();
    }

    @Test
    @DisplayName("should return null for /api/messages/ even with Bearer token present")
    void shouldReturnNullForApiMessagesWithBearerToken() {
        when(request.getRequestURI()).thenReturn("/api/messages/pt");
        when(request.getMethod()).thenReturn("GET");
        when(request.getHeader("Authorization")).thenReturn("Bearer expired-token");

        assertThat(resolver.resolve(request)).isNull();
    }

    // --- Other known public endpoints ---

    @ParameterizedTest
    @ValueSource(strings = {
        "/api/translations",
        "/api/catalog/search",
        "/api/auth/login",
        "/api/ogc/wfs",
        "/actuator/health"
    })
    @DisplayName("should return null for known public endpoint prefixes")
    void shouldReturnNullForKnownPublicEndpoints(String path) {
        when(request.getRequestURI()).thenReturn(path);
        when(request.getMethod()).thenReturn("GET");

        assertThat(resolver.resolve(request)).isNull();
    }

    // --- Non-public endpoints should delegate ---

    @Test
    @DisplayName("should delegate for non-public endpoint without Bearer token")
    void shouldDelegateForNonPublicEndpointWithoutToken() {
        when(request.getRequestURI()).thenReturn("/api/admin/catalog");
        when(request.getMethod()).thenReturn("GET");

        // DefaultBearerTokenResolver returns null when no token is present
        assertThat(resolver.resolve(request)).isNull();
    }

    @Test
    @DisplayName("should delegate for non-public endpoint with Bearer token")
    void shouldDelegateForNonPublicEndpointWithToken() {
        when(request.getRequestURI()).thenReturn("/api/admin/catalog");
        when(request.getMethod()).thenReturn("GET");
        when(request.getHeader("Authorization")).thenReturn("Bearer some-token");

        // DefaultBearerTokenResolver extracts the token value
        assertThat(resolver.resolve(request)).isEqualTo("some-token");
    }

    // --- Edge cases ---

    @Test
    @DisplayName("should not match /api/messages-other as public (different prefix)")
    void shouldNotMatchMessagesOtherPrefix() {
        when(request.getRequestURI()).thenReturn("/api/messages-other/pt");
        when(request.getMethod()).thenReturn("GET");
        when(request.getHeader("Authorization")).thenReturn("Bearer some-token");

        // /api/messages-other does not match /api/messages/ prefix
        assertThat(resolver.resolve(request)).isEqualTo("some-token");
    }
}
