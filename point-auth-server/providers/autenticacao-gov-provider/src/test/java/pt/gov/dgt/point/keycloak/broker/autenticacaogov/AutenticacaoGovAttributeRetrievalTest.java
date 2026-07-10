package pt.gov.dgt.point.keycloak.broker.autenticacaogov;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.keycloak.events.EventBuilder;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Integration test for Autenticação.gov two-step attribute retrieval process.
 * <p>
 * According to the Autenticação.gov specification, obtaining user attributes requires:
 * <ol>
 *   <li>POST request to AttributeManager API with JSON: {"token": "&lt;access_token&gt;"}</li>
 *   <li>Response contains: {"token": "&lt;token&gt;", "authenticationContextId": "&lt;context_id&gt;"}</li>
 *   <li>GET request to AttributeManager API with query params: ?token=&lt;token&gt;&authenticationContextId=&lt;context_id&gt;</li>
 *   <li>Response contains the actual user attributes with states: Available, Pending, or NotAvailable</li>
 * </ol>
 * <p>
 * Polling stops when no attributes are still Pending (all are either Available or NotAvailable).
 * NotAvailable means the attribute definitively cannot be obtained — the user will complete their
 * profile during the Keycloak registration flow.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("AutenticacaoGov Attribute Retrieval Tests")
class AutenticacaoGovAttributeRetrievalTest {

    @Mock
    private KeycloakSession session;

    @Mock
    private RealmModel realm;

    @Mock
    private EventBuilder event;

    @Mock
    private AutenticacaoGovIdentityProviderConfig config;

    private AutenticacaoGovIdentityProvider provider;

    private final ObjectMapper objectMapper = new ObjectMapper();

    // Test data based on real Autenticação.gov responses
    // NIC URI as per AuthenticationAttributes.NIC constant
    private static final String NIC_URI = "http://interop.gov.pt/MDC/Cidadao/NIC";
    private static final String FIRST_NAME_URI = "http://interop.gov.pt/MDC/Cidadao/NomeProprio";
    private static final String LAST_NAME_URI = "http://interop.gov.pt/DadosCC/Cidadao/NomeApelido";
    private static final String EMAIL_URI = "http://interop.gov.pt/DadosCC/Cidadao/CorreioElectronico";
    private static final String MOBILE_PHONE_URI = "http://interop.gov.pt/DadosCC/Cidadao/NumeroTelefoneMovel";

    @BeforeEach
    void setUp() {
        // Note: We cannot fully test the HTTP interactions without mocking SimpleHttp,
        // which is complex. This test focuses on verifying the logic structure.
        provider = new AutenticacaoGovIdentityProvider(session, config);
    }

    // ============================================
    // TWO-STEP PROCESS VERIFICATION TESTS
    // ============================================

    @Test
    @DisplayName("Should verify fetchUserInfo method exists and has correct signature")
    void shouldHaveFetchUserInfoMethod() throws NoSuchMethodException {
        var method = AutenticacaoGovIdentityProvider.class.getDeclaredMethod(
            "fetchUserInfo",
            String.class
        );

        assertThat(method).isNotNull();
        assertThat(method.getReturnType()).isEqualTo(JsonNode.class);
        assertThat(method.getParameterCount()).isEqualTo(1);
        assertThat(method.getParameterTypes()[0]).isEqualTo(String.class);
    }

    @Test
    @DisplayName("Should verify extractIdentityFromProfile method exists and has correct signature")
    void shouldHaveExtractIdentityFromProfileMethod() throws NoSuchMethodException {
        var method = AutenticacaoGovIdentityProvider.class.getDeclaredMethod(
            "extractIdentityFromProfile",
            EventBuilder.class,
            JsonNode.class
        );

        assertThat(method).isNotNull();
        assertThat(method.getParameterCount()).isEqualTo(2);
        assertThat(method.getParameterTypes()[0]).isEqualTo(EventBuilder.class);
        assertThat(method.getParameterTypes()[1]).isEqualTo(JsonNode.class);
    }

    @Test
    @DisplayName("Should verify extractCustomAttributes method exists for Portuguese attribute extraction")
    void shouldHaveExtractCustomAttributesMethod() throws NoSuchMethodException {
        var method = AutenticacaoGovIdentityProvider.class.getDeclaredMethod(
            "extractCustomAttributes",
            org.keycloak.broker.provider.BrokeredIdentityContext.class,
            JsonNode.class
        );

        assertThat(method).isNotNull();
        assertThat(method.getParameterCount()).isEqualTo(2);
        assertThat(method.getParameterTypes()[0]).isEqualTo(org.keycloak.broker.provider.BrokeredIdentityContext.class);
        assertThat(method.getParameterTypes()[1]).isEqualTo(JsonNode.class);
    }

    // ============================================
    // ATTRIBUTE EXTRACTION TESTS
    // ============================================

    @Test
    @DisplayName("Should correctly extract Portuguese-specific attributes (NIC, NomeProprio) from array format")
    void shouldExtractPortugueseAttributes() throws Exception {
        // Given: User info response with Portuguese attributes in Autenticação.Gov array format
        JsonNode userInfo = objectMapper.readTree(
            "[{\"name\":\"" + NIC_URI + "\",\"value\":\"123456789\",\"state\":\"Available\"}," +
            "{\"name\":\"" + FIRST_NAME_URI + "\",\"value\":\"João Manuel\",\"state\":\"Available\"}," +
            "{\"name\":\"" + EMAIL_URI + "\",\"value\":\"joao.silva@example.com\",\"state\":\"Available\"}]"
        );

        // When: Extract identity from profile
        var identity = provider.extractIdentityFromProfile(event, userInfo);

        // Then: Should extract all attributes correctly
        assertThat(identity).isNotNull();
        // NIC is used as the subject/username
        assertThat(identity.getId()).isEqualTo("123456789");
        assertThat(identity.getUsername()).isEqualTo("123456789");
        assertThat(identity.getEmail()).isEqualTo("joao.silva@example.com");

        // Verify Portuguese-specific attributes are stored
        assertThat(identity.getUserAttribute(UserAttributes.NIC_ENC)).isEqualTo("123456789");
        assertThat(identity.getUserAttribute(UserAttributes.FIRST_NAME)).isEqualTo("João Manuel");
        assertThat(identity.getUserAttribute(UserAttributes.EMAIL)).isEqualTo("joao.silva@example.com");
    }

    @Test
    @DisplayName("Should handle missing optional attributes gracefully")
    void shouldHandleMissingOptionalAttributes() throws Exception {
        // Given: Minimal user info response (only required NIC field) in array format
        JsonNode userInfo = objectMapper.readTree(
            "[{\"name\":\"" + NIC_URI + "\",\"value\":\"987654321\",\"state\":\"Available\"}]"
        );

        // When: Extract identity from profile
        var identity = provider.extractIdentityFromProfile(event, userInfo);

        // Then: Should create identity without errors
        assertThat(identity).isNotNull();
        assertThat(identity.getId()).isEqualTo("987654321");
        assertThat(identity.getUsername()).isEqualTo("987654321");

        // NIC is set since it was provided
        assertThat(identity.getUserAttribute(UserAttributes.NIC_ENC)).isEqualTo("987654321");

        // Optional attributes should be null or empty
        assertThat(identity.getUserAttribute(UserAttributes.FIRST_NAME)).isNullOrEmpty();
        assertThat(identity.getUserAttribute(UserAttributes.EMAIL)).isNullOrEmpty();
    }

    @Test
    @DisplayName("Should throw exception when NIC attribute is missing")
    void shouldThrowExceptionWhenNicMissing() throws Exception {
        // Given: User info response without NIC (mandatory field)
        JsonNode userInfo = objectMapper.readTree(
            "[{\"name\":\"" + FIRST_NAME_URI + "\",\"value\":\"João Silva\",\"state\":\"Available\"}]"
        );

        // When/Then: Should throw exception
        assertThatThrownBy(() -> provider.extractIdentityFromProfile(event, userInfo))
            .isInstanceOf(org.keycloak.broker.provider.IdentityBrokerException.class)
            .hasMessageContaining("NIC");
    }

    @Test
    @DisplayName("Should handle NotAvailable attributes and still extract NIC when available")
    void shouldHandleNotAvailableAttributes() throws Exception {
        // Given: Response where email and phone are NotAvailable but NIC is available.
        // NotAvailable attributes have null values — user will complete these during registration.
        JsonNode userInfo = objectMapper.readTree(
            "[{\"name\":\"" + EMAIL_URI + "\",\"value\":null,\"state\":\"NotAvailable\"}," +
            "{\"name\":\"" + LAST_NAME_URI + "\",\"value\":\"Silva\",\"state\":\"Available\"}," +
            "{\"name\":\"" + NIC_URI + "\",\"value\":\"123456789\",\"state\":\"Available\"}," +
            "{\"name\":\"" + MOBILE_PHONE_URI + "\",\"value\":null,\"state\":\"NotAvailable\"}]"
        );

        // When: Extract identity from profile
        var identity = provider.extractIdentityFromProfile(event, userInfo);

        // Then: Should extract NIC and available attributes; NotAvailable attributes should be null
        assertThat(identity).isNotNull();
        assertThat(identity.getId()).isEqualTo("123456789");
        assertThat(identity.getUsername()).isEqualTo("123456789");
        assertThat(identity.getUserAttribute(UserAttributes.NIC_ENC)).isEqualTo("123456789");

        // NotAvailable attributes should not be set
        assertThat(identity.getEmail()).isNullOrEmpty();
        assertThat(identity.getUserAttribute(UserAttributes.EMAIL)).isNullOrEmpty();
        assertThat(identity.getUserAttribute(UserAttributes.MOBILE_PHONE)).isNullOrEmpty();
    }

    // ============================================
    // RETURNING USER DETECTION TESTS
    // ============================================

    @Test
    @DisplayName("Should detect returning user when user already has a federated identity")
    void shouldDetectReturningUser() {
        // Given
        String nic = "123456789";
        var context = mock(org.keycloak.models.KeycloakContext.class);
        var userProvider = mock(org.keycloak.models.UserProvider.class);
        var federatedIdentity = new org.keycloak.models.FederatedIdentityModel("autenticacao-gov", nic, null);
        var existingUser = mock(org.keycloak.models.UserModel.class);

        when(session.getContext()).thenReturn(context);
        when(context.getRealm()).thenReturn(realm);
        when(config.getAlias()).thenReturn("autenticacao-gov");
        when(session.users()).thenReturn(userProvider);
        when(userProvider.getUserByFederatedIdentity(realm, federatedIdentity)).thenReturn(existingUser);

        // When
        boolean isReturning = provider.isReturningUser(nic);

        // Then
        assertThat(isReturning).isTrue();
    }

    @Test
    @DisplayName("Should detect new user when no federated identity exists")
    void shouldDetectNewUser() {
        // Given
        String nic = "999999999";
        var context = mock(org.keycloak.models.KeycloakContext.class);
        var userProvider = mock(org.keycloak.models.UserProvider.class);

        when(session.getContext()).thenReturn(context);
        when(context.getRealm()).thenReturn(realm);
        when(config.getAlias()).thenReturn("autenticacao-gov");
        when(session.users()).thenReturn(userProvider);
        // getUserByFederatedIdentity will return null by default for mocks
        
        // When
        boolean isReturning = provider.isReturningUser(nic);

        // Then
        assertThat(isReturning).isFalse();
    }

    // ============================================
    // PENDING ATTRIBUTE DETECTION TESTS
    // ============================================

    @Nested
    @DisplayName("hasPendingAttributes tests")
    class HasPendingAttributesTests {

        @Test
        @DisplayName("Should return false when all attributes are Available")
        void shouldReturnFalseWhenAllAvailable() throws Exception {
            JsonNode attributes = objectMapper.readTree(
                "[{\"name\":\"" + NIC_URI + "\",\"value\":\"123456789\",\"state\":\"Available\"}," +
                "{\"name\":\"" + EMAIL_URI + "\",\"value\":\"user@example.com\",\"state\":\"Available\"}]"
            );

            assertThat(provider.hasPendingAttributes(attributes)).isFalse();
        }

        @Test
        @DisplayName("Should return false when some attributes are NotAvailable and none are Pending")
        void shouldReturnFalseWhenSomeNotAvailable() throws Exception {
            // This is the key fix: NotAvailable should NOT keep the poll loop running.
            // When all attributes resolve to Available or NotAvailable → stop polling
            JsonNode attributes = objectMapper.readTree(
                "[{\"name\":\"" + EMAIL_URI + "\",\"value\":null,\"state\":\"NotAvailable\"}," +
                "{\"name\":\"" + LAST_NAME_URI + "\",\"value\":\"Silva\",\"state\":\"Available\"}," +
                "{\"name\":\"" + NIC_URI + "\",\"value\":\"123456789\",\"state\":\"Available\"}," +
                "{\"name\":\"" + MOBILE_PHONE_URI + "\",\"value\":null,\"state\":\"NotAvailable\"}]"
            );

            assertThat(provider.hasPendingAttributes(attributes)).isFalse();
        }

        @Test
        @DisplayName("Should return true when NomeProprio is Pending while others are settled")
        void shouldReturnTrueWhenNomeProprioPending() throws Exception {
            // Given: Real-world partial response example — only NomeProprio is still pending
            JsonNode attributes = objectMapper.readTree(
                "[{\"name\":\"" + EMAIL_URI + "\",\"value\":null,\"state\":\"NotAvailable\"}," +
                "{\"name\":\"" + LAST_NAME_URI + "\",\"value\":\"Silva\",\"state\":\"Available\"}," +
                "{\"name\":\"" + FIRST_NAME_URI + "\",\"value\":null,\"state\":\"Pending\"}," +
                "{\"name\":\"" + MOBILE_PHONE_URI + "\",\"value\":null,\"state\":\"NotAvailable\"}]"
            );

            // Should keep polling since NomeProprio is Pending
            assertThat(provider.hasPendingAttributes(attributes)).isTrue();
        }

        @Test
        @DisplayName("Should return true when any attribute is Pending")
        void shouldReturnTrueWhenAnyPending() throws Exception {
            JsonNode attributes = objectMapper.readTree(
                "[{\"name\":\"" + EMAIL_URI + "\",\"value\":null,\"state\":\"NotAvailable\"}," +
                "{\"name\":\"" + LAST_NAME_URI + "\",\"value\":\"Silva\",\"state\":\"Available\"}," +
                "{\"name\":\"" + FIRST_NAME_URI + "\",\"value\":null,\"state\":\"Pending\"}," +
                "{\"name\":\"" + MOBILE_PHONE_URI + "\",\"value\":null,\"state\":\"NotAvailable\"}]"
            );

            assertThat(provider.hasPendingAttributes(attributes)).isTrue();
        }

        @Test
        @DisplayName("Should return true when multiple attributes are Pending")
        void shouldReturnTrueWhenMultiplePending() throws Exception {
            JsonNode attributes = objectMapper.readTree(
                "[{\"name\":\"" + NIC_URI + "\",\"value\":null,\"state\":\"Pending\"}," +
                "{\"name\":\"" + FIRST_NAME_URI + "\",\"value\":null,\"state\":\"Pending\"}]"
            );

            assertThat(provider.hasPendingAttributes(attributes)).isTrue();
        }

        @Test
        @DisplayName("Should return false for null input")
        void shouldReturnFalseForNullInput() {
            assertThat(provider.hasPendingAttributes(null)).isFalse();
        }

        @Test
        @DisplayName("Should return false for empty array")
        void shouldReturnFalseForEmptyArray() throws Exception {
            JsonNode attributes = objectMapper.readTree("[]");
            assertThat(provider.hasPendingAttributes(attributes)).isFalse();
        }

        @Test
        @DisplayName("Should return false for attributes without state field")
        void shouldReturnFalseForAttributesWithoutState() throws Exception {
            JsonNode attributes = objectMapper.readTree(
                "[{\"name\":\"" + NIC_URI + "\",\"value\":\"123456789\"}]"
            );

            assertThat(provider.hasPendingAttributes(attributes)).isFalse();
        }
    }
}
