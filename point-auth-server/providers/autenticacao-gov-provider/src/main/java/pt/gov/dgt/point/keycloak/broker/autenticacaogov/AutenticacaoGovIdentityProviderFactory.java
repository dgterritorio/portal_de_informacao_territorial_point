package pt.gov.dgt.point.keycloak.broker.autenticacaogov;

import org.keycloak.broker.provider.AbstractIdentityProviderFactory;
import org.keycloak.broker.provider.IdentityProviderFactory;
import org.keycloak.models.IdentityProviderModel;
import org.keycloak.models.KeycloakSession;
import org.keycloak.provider.ProviderConfigProperty;
import org.keycloak.provider.ProviderConfigurationBuilder;

import java.util.List;

/**
 * Factory for creating AutenticacaoGovIdentityProvider instances.
 * 
 * This factory is registered as a Keycloak SPI and appears in the
 * "Add Identity Provider" dropdown in the Keycloak admin console.
 */
public class AutenticacaoGovIdentityProviderFactory 
        extends AbstractIdentityProviderFactory<AutenticacaoGovIdentityProvider> 
        implements IdentityProviderFactory<AutenticacaoGovIdentityProvider> {

    public static final String PROVIDER_ID = "autenticacao-gov";
    public static final String PROVIDER_NAME = "Autenticação.Gov";

    @Override
    public String getName() {
        return PROVIDER_NAME;
    }

    @Override
    public String getId() {
        return PROVIDER_ID;
    }

    @Override
    public AutenticacaoGovIdentityProvider create(KeycloakSession session, IdentityProviderModel model) {
        return new AutenticacaoGovIdentityProvider(session, new AutenticacaoGovIdentityProviderConfig(model));
    }

    @Override
    public AutenticacaoGovIdentityProviderConfig createConfig() {
        return new AutenticacaoGovIdentityProviderConfig();
    }

    @Override
    public List<ProviderConfigProperty> getConfigProperties() {
        return ProviderConfigurationBuilder.create()
                // Authorization URL
                .property()
                .name(AutenticacaoGovIdentityProviderConfig.AUTHORIZATION_URL)
                .label("Authorization URL")
                .helpText("OAuth2 authorization endpoint. " +
                        "Preprod: https://preprod.autenticacao.gov.pt/oauth/askauthorization | " +
                        "Prod: https://www.autenticacao.gov.pt/oauth/askauthorization")
                .type(ProviderConfigProperty.STRING_TYPE)
                .defaultValue("https://preprod.autenticacao.gov.pt/oauth/authorize")
                .add()

                // UserInfo URL
                .property()
                .name(AutenticacaoGovIdentityProviderConfig.USERINFO_URL)
                .label("UserInfo URL")
                .helpText("OAuth2 UserInfo endpoint. " +
                        "Preprod: https://preprod.autenticacao.gov.pt/oauth/userinfo | " +
                        "Prod: https://www.autenticacao.gov.pt/oauth/userinfo")
                .type(ProviderConfigProperty.STRING_TYPE)
                .defaultValue("https://preprod.autenticacao.gov.pt/oauth/userinfo")
                .add()

                // Logout URL
                .property()
                .name(AutenticacaoGovIdentityProviderConfig.LOGOUT_URL)
                .label("Logout URL")
                .helpText("OAuth2 logout endpoint. " +
                        "Preprod: https://preprod.autenticacao.gov.pt/oauth/logout | " +
                        "Prod: https://www.autenticacao.gov.pt/oauth/logout")
                .type(ProviderConfigProperty.STRING_TYPE)
                .defaultValue("https://preprod.autenticacao.gov.pt/oauth/logout")
                .add()

                // Attribute Manager URL (optional)
                .property()
                .name(AutenticacaoGovIdentityProviderConfig.ATTRIBUTE_MANAGER_URL)
                .label("Attribute Manager URL (Optional)")
                .helpText("FA Attribute Manager endpoint for fetching additional user attributes")
                .type(ProviderConfigProperty.STRING_TYPE)
                .add()

                // Client ID
                .property()
                .name(AutenticacaoGovIdentityProviderConfig.CLIENT_ID)
                .label("Client ID")
                .helpText("OAuth2 Client ID provided by AMA")
                .type(ProviderConfigProperty.STRING_TYPE)
                .required(true)
                .add()

                // Default Scope
                .property()
                .name(AutenticacaoGovIdentityProviderConfig.DEFAULT_SCOPE)
                .label("Default Scopes")
                .helpText("Space-separated list of OAuth2 scopes to request")
                .type(ProviderConfigProperty.STRING_TYPE)
                .defaultValue("openid profile http://interop.gov.pt/MDC/Cidadao/NIC")
                .add()

                // Attribute Poll Timeout (ms)
                .property()
                .name(AutenticacaoGovIdentityProviderConfig.ATTRIBUTE_POLL_TIMEOUT_MS)
                .label("Attribute Poll Timeout (ms)")
                .helpText("Maximum time to wait for attributes to become Available (in milliseconds). Default: 45000")
                .type(ProviderConfigProperty.STRING_TYPE)
                .defaultValue("45000")
                .add()

                // Attribute Poll Interval (ms)
                .property()
                .name(AutenticacaoGovIdentityProviderConfig.ATTRIBUTE_POLL_INTERVAL_MS)
                .label("Attribute Poll Interval (ms)")
                .helpText("Time between attribute polling attempts (in milliseconds). Default: 1500")
                .type(ProviderConfigProperty.STRING_TYPE)
                .defaultValue("1500")
                .add()

                .build();
    }
}

