package pt.gov.dgt.point.keycloak.broker.autenticacaogov;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.keycloak.broker.provider.BrokeredIdentityContext;
import org.keycloak.broker.provider.UserAuthenticationIdentityProvider.AuthenticationCallback;
import org.keycloak.events.EventBuilder;
import org.keycloak.models.IdentityProviderModel;
import org.keycloak.models.KeycloakContext;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.sessions.AuthenticationSessionModel;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Method;
import java.net.URI;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Integration test for AutenticacaoGovEndpoint.
 * <p>
 * This test verifies the OAuth2 implicit flow callback handling, including:
 * - Fragment extraction HTML page generation
 * - Access token validation
 * - User info fetching
 * - Identity context creation
 * - Error handling
 */
@ExtendWith(MockitoExtension.class)
class AutenticacaoGovEndpointTest {

    @Mock
    private AutenticacaoGovIdentityProvider provider;

    @Mock
    private AutenticacaoGovIdentityProviderConfig config;

    @Mock
    private AuthenticationCallback callback;

    @Mock
    private RealmModel realm;

    @Mock
    private EventBuilder event;

    @Mock
    private KeycloakSession session;

    @Mock
    private KeycloakContext keycloakContext;

    @Mock
    private AuthenticationSessionModel authSession;

    @Mock
    private IdentityProviderModel identityProviderModel;

    @Mock
    private UriInfo uriInfo;

    private AutenticacaoGovEndpoint endpoint;

    private final ObjectMapper objectMapper = new ObjectMapper();

    // Real-world example from Autenticação.Gov
    private static final String REAL_ACCESS_TOKEN = "c6f09eca-ab55-4aaa-8d67-84247c0edcbd";
    private static final String REAL_STATE = "kWYKDcv46LszLuixSMHRd5cwUD3W-ibvRUxqUBmW1vQ.bSY0KqZazC4.Vfojh194Q7ikAwPMTfj5dQ.eyJydSI6Imh0dHBzOi8vcHJlcG9pbnQuZGd0ZXJyaXRvcmlvLmdvdi5wdC8iLCJydCI6ImNvZGUiLCJybSI6ImZyYWdtZW50Iiwic3QiOiJhNmExMTE5NS1jNGExLTRlMzItYjQ1Ni04NGQzNGM2YTMyNjIifQ";

    @BeforeEach
    void setUp() throws Exception {
        endpoint = new AutenticacaoGovEndpoint(provider, config, callback, realm, event);

        // Mock UriInfo to return a test URI (lenient because not all tests use it)
        URI testUri = new URI("https://test.example.com/realms/test/broker/autenticacao-gov/endpoint");
        lenient().when(uriInfo.getRequestUri()).thenReturn(testUri);
    }

    // ============================================
    // JAX-RS ANNOTATION TESTS
    // ============================================

    @Test
    @DisplayName("Should have @Path annotation on authResponse method")
    void shouldHavePathAnnotationOnMethod() throws NoSuchMethodException {
        Method authResponseMethod = AutenticacaoGovEndpoint.class.getMethod(
            "authResponse",
            UriInfo.class,
            String.class,
            String.class,
            String.class,
            String.class,
            String.class,
            String.class
        );

        Path pathAnnotation = authResponseMethod.getAnnotation(Path.class);
        assertThat(pathAnnotation).isNotNull();
        assertThat(pathAnnotation.value()).isEqualTo("/");
    }

    @Test
    @DisplayName("Should have authResponse method with correct signature")
    void shouldHaveAuthResponseMethod() throws NoSuchMethodException {
        Method authResponseMethod = AutenticacaoGovEndpoint.class.getMethod(
            "authResponse",
            UriInfo.class,  // uriInfo
            String.class,   // state
            String.class,   // access_token
            String.class,   // error
            String.class,   // error_description
            String.class,   // client_id
            String.class    // tab_id
        );

        assertThat(authResponseMethod).isNotNull();
        assertThat(authResponseMethod.getReturnType()).isEqualTo(Response.class);
    }

    @Test
    @DisplayName("Should have @GET annotation on authResponse method")
    void shouldHaveGetAnnotationOnAuthResponse() throws NoSuchMethodException {
        Method authResponseMethod = AutenticacaoGovEndpoint.class.getMethod(
            "authResponse",
            UriInfo.class,
            String.class,
            String.class,
            String.class,
            String.class,
            String.class,
            String.class
        );

        jakarta.ws.rs.GET getAnnotation = authResponseMethod.getAnnotation(jakarta.ws.rs.GET.class);
        assertThat(getAnnotation).isNotNull();
    }

    @Test
    @DisplayName("Should have @QueryParam annotations on query parameters")
    void shouldHaveQueryParamAnnotationsOnAuthResponse() throws NoSuchMethodException {
        Method authResponseMethod = AutenticacaoGovEndpoint.class.getMethod(
            "authResponse",
            UriInfo.class,
            String.class,
            String.class,
            String.class,
            String.class,
            String.class,
            String.class
        );

        var parameterAnnotations = authResponseMethod.getParameterAnnotations();

        // Parameter 0 is UriInfo with @Context annotation
        assertThat(parameterAnnotations[0]).hasSize(1);
        assertThat(parameterAnnotations[0][0]).isInstanceOf(jakarta.ws.rs.core.Context.class);

        // Verify state parameter has @QueryParam("state")
        assertThat(parameterAnnotations[1]).hasSize(1);
        assertThat(parameterAnnotations[1][0]).isInstanceOf(jakarta.ws.rs.QueryParam.class);
        assertThat(((jakarta.ws.rs.QueryParam) parameterAnnotations[1][0]).value()).isEqualTo("state");

        // Verify access_token parameter has @QueryParam("access_token")
        assertThat(parameterAnnotations[2]).hasSize(1);
        assertThat(parameterAnnotations[2][0]).isInstanceOf(jakarta.ws.rs.QueryParam.class);
        assertThat(((jakarta.ws.rs.QueryParam) parameterAnnotations[2][0]).value()).isEqualTo("access_token");

        // Verify error parameter has @QueryParam("error")
        assertThat(parameterAnnotations[3]).hasSize(1);
        assertThat(parameterAnnotations[3][0]).isInstanceOf(jakarta.ws.rs.QueryParam.class);
        assertThat(((jakarta.ws.rs.QueryParam) parameterAnnotations[3][0]).value()).isEqualTo("error");

        // Verify error_description parameter has @QueryParam("error_description")
        assertThat(parameterAnnotations[4]).hasSize(1);
        assertThat(parameterAnnotations[4][0]).isInstanceOf(jakarta.ws.rs.QueryParam.class);
        assertThat(((jakarta.ws.rs.QueryParam) parameterAnnotations[4][0]).value()).isEqualTo("error_description");

        // Verify client_id parameter has @QueryParam("client_id")
        assertThat(parameterAnnotations[5]).hasSize(1);
        assertThat(parameterAnnotations[5][0]).isInstanceOf(jakarta.ws.rs.QueryParam.class);
        assertThat(((jakarta.ws.rs.QueryParam) parameterAnnotations[5][0]).value()).isEqualTo("client_id");

        // Verify tab_id parameter has @QueryParam("tab_id")
        assertThat(parameterAnnotations[6]).hasSize(1);
        assertThat(parameterAnnotations[6][0]).isInstanceOf(jakarta.ws.rs.QueryParam.class);
        assertThat(((jakarta.ws.rs.QueryParam) parameterAnnotations[6][0]).value()).isEqualTo("tab_id");
    }

    @Test
    @DisplayName("Should be a public class (required for JAX-RS)")
    void shouldBePublicClass() {
        int modifiers = AutenticacaoGovEndpoint.class.getModifiers();
        assertThat(java.lang.reflect.Modifier.isPublic(modifiers)).isTrue();
    }

    // ============================================
    // OAUTH2 IMPLICIT FLOW CALLBACK TESTS
    // ============================================

    @Test
    @DisplayName("Should return fragment extractor HTML when no query parameters (initial callback)")
    void shouldReturnFragmentExtractorHtmlWhenNoQueryParams() {
        // Given: Initial callback from Autenticação.Gov with parameters in URL fragment
        // The fragment (#access_token=...&state=...) is not sent to the server
        // So all query parameters are null

        // When: Endpoint receives the initial callback
        Response response = endpoint.authResponse(uriInfo, null, null, null, null, null, null);

        // Then: Should return HTML page that extracts fragment
        assertThat(response.getStatus()).isEqualTo(200);
        assertThat(response.getEntity()).isNotNull();
        assertThat(response.getEntity()).isInstanceOf(String.class);

        String html = (String) response.getEntity();
        assertThat(html).contains("<!DOCTYPE html>");
        assertThat(html).contains("window.location.hash");
        assertThat(html).contains("access_token");
        assertThat(html).contains("state");
        assertThat(html).contains("A processar autenticação");
    }

    @Test
    @DisplayName("Should return fragment extractor HTML when only state is missing")
    void shouldReturnFragmentExtractorHtmlWhenStateMissing() {
        // Given: Callback with access_token but no state (shouldn't happen, but defensive)
        String accessToken = REAL_ACCESS_TOKEN;

        // When
        Response response = endpoint.authResponse(uriInfo, null, accessToken, null, null, null, null);

        // Then: Should return fragment extractor HTML
        assertThat(response.getStatus()).isEqualTo(200);
        String html = (String) response.getEntity();
        assertThat(html).contains("<!DOCTYPE html>");
    }

    @Test
    @DisplayName("Should return fragment extractor HTML when only access_token is missing")
    void shouldReturnFragmentExtractorHtmlWhenAccessTokenMissing() {
        // Given: Callback with state but no access_token (shouldn't happen, but defensive)
        String state = REAL_STATE;

        // When
        Response response = endpoint.authResponse(uriInfo, state, null, null, null, null, null);

        // Then: Should return fragment extractor HTML
        assertThat(response.getStatus()).isEqualTo(200);
        String html = (String) response.getEntity();
        assertThat(html).contains("<!DOCTYPE html>");
    }



    @Test
    @DisplayName("Should successfully process valid callback with access_token and state")
    void shouldSuccessfullyProcessValidCallback() throws Exception {
        // Given: Valid callback after JavaScript extracted fragment parameters
        String accessToken = REAL_ACCESS_TOKEN;
        String state = REAL_STATE;

        // Mock user info response in Autenticação.Gov array format
        // [{"name":"http://interop.gov.pt/MDC/Cidadao/NIC","value":"32266615","state":"Available"}]
        JsonNode userInfo = objectMapper.readTree(
            "[{\"name\":\"http://interop.gov.pt/MDC/Cidadao/NIC\",\"value\":\"32266615\",\"state\":\"Available\"}," +
            "{\"name\":\"http://interop.gov.pt/MDC/Cidadao/NomeCompleto\",\"value\":\"João Silva\",\"state\":\"Available\"}," +
            "{\"name\":\"http://interop.gov.pt/MDC/Cidadao/CorreioElectronico\",\"value\":\"user@example.com\",\"state\":\"Available\"}]"
        );

        // Mock identity context - NIC is used as the subject/username
        BrokeredIdentityContext identity = new BrokeredIdentityContext("32266615", identityProviderModel);
        identity.setUsername("32266615");
        identity.setEmail("user@example.com");
        identity.setFirstName("João");
        identity.setLastName("Silva");

        // Mock successful authentication response
        Response authResponse = Response.ok().build();

        // Configure mocks for authentication session resolution
        when(callback.getAndVerifyAuthenticationSession(state)).thenReturn(authSession);
        when(provider.getSession()).thenReturn(session);
        when(session.getContext()).thenReturn(keycloakContext);

        // Configure mocks for user info and identity
        when(provider.fetchUserInfo(accessToken)).thenReturn(userInfo);
        when(provider.extractIdentityFromProfile(any(EventBuilder.class), any(JsonNode.class)))
            .thenReturn(identity);
        when(callback.authenticated(any(BrokeredIdentityContext.class))).thenReturn(authResponse);

        // When: Endpoint receives callback with extracted parameters
        Response response = endpoint.authResponse(uriInfo, state, accessToken, null, null, null, null);

        // Then: Should successfully authenticate
        assertThat(response.getStatus()).isEqualTo(200);

        // Verify authentication session was resolved and set
        verify(callback).getAndVerifyAuthenticationSession(state);
        verify(keycloakContext).setAuthenticationSession(authSession);

        // Verify interactions
        verify(provider).fetchUserInfo(accessToken);
        verify(provider).extractIdentityFromProfile(any(EventBuilder.class), any(JsonNode.class));
        verify(callback).authenticated(any(BrokeredIdentityContext.class));
    }
}
