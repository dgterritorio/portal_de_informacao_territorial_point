package pt.gov.dgt.point.keycloak.broker.autenticacaogov;

import org.keycloak.broker.oidc.OAuth2IdentityProviderConfig;
import org.keycloak.models.IdentityProviderModel;

/**
 * Configuration for Autenticação.Gov Identity Provider.
 * <p>
 * Extends OAuth2IdentityProviderConfig to support OAuth2 implicit flow with response_type=token as required by Autenticação.Gov.
 */
public class AutenticacaoGovIdentityProviderConfig extends OAuth2IdentityProviderConfig {

  // Configuration keys
  public static final String AUTHORIZATION_URL = "authorizationUrl";
  public static final String USERINFO_URL = "userInfoUrl";
  public static final String LOGOUT_URL = "logoutUrl";
  public static final String ATTRIBUTE_MANAGER_URL = "attributeManagerUrl";
  public static final String DEFAULT_SCOPE = "defaultScope";
  public static final String CLIENT_ID = "clientId";
  public static final String CLIENT_SECRET = null;

  // Polling configuration for attribute retrieval
  public static final String ATTRIBUTE_POLL_TIMEOUT_MS = "attributePollTimeoutMs";
  public static final String ATTRIBUTE_POLL_INTERVAL_MS = "attributePollIntervalMs";
  public static final long DEFAULT_ATTRIBUTE_POLL_TIMEOUT_MS = 60000L;
  public static final long DEFAULT_ATTRIBUTE_POLL_INTERVAL_MS = 2000L;

  // Autenticação.Gov specific scopes
  public static final String SCOPE_OPENID = "openid";
  public static final String SCOPE_PROFILE = "profile";
  public static final String SCOPE_NIC = "http://interop.gov.pt/MDC/Cidadao/NIC";

  public AutenticacaoGovIdentityProviderConfig(IdentityProviderModel model) {
    super(model);
  }

  public AutenticacaoGovIdentityProviderConfig() {
    super();
  }

  /**
   * Get the authorization endpoint URL.
   */
  public String getAuthorizationUrl() {
    return getConfig().get(AUTHORIZATION_URL);
  }

  public void setAuthorizationUrl(String url) {
    getConfig().put(AUTHORIZATION_URL, url);
  }

  /**
   * Get the UserInfo endpoint URL
   */
  public String getUserInfoUrl() {
    return getConfig().get(USERINFO_URL);
  }

  public void setUserInfoUrl(String url) {
    getConfig().put(USERINFO_URL, url);
  }

  /**
   * Get the logout endpoint URL
   */
  public String getLogoutUrl() {
    return getConfig().get(LOGOUT_URL);
  }

  public void setLogoutUrl(String url) {
    getConfig().put(LOGOUT_URL, url);
  }

  /**
   * Get the Attribute Manager endpoint URL. Used to fetch additional user attributes after authentication.
   */
  public String getAttributeManagerUrl() {
    return getConfig().get(ATTRIBUTE_MANAGER_URL);
  }

  public void setAttributeManagerUrl(String url) {
    getConfig().put(ATTRIBUTE_MANAGER_URL, url);
  }

  /**
   * Get the default scopes to request. Default: "openid profile http://interop.gov.pt/MDC/Cidadao/NIC"
   */
  public String getDefaultScope() {
    String scope = getConfig().get(DEFAULT_SCOPE);
    if (scope == null || scope.isEmpty()) {
      return SCOPE_OPENID + " " + SCOPE_PROFILE + " " + SCOPE_NIC;
    }
    return scope;
  }

  public void setDefaultScope(String scope) {
    getConfig().put(DEFAULT_SCOPE, scope);
  }

  @Override
  public String getClientId() {
    return getConfig().get(CLIENT_ID);
  }

  public void setClientId(String clientId) {
    getConfig().put(CLIENT_ID, clientId);
  }

  /**
   * Get the polling timeout in milliseconds for attribute retrieval.
   * Default: 8000ms (8 seconds)
   */
  public long getAttributePollTimeoutMs() {
    String value = getConfig().get(ATTRIBUTE_POLL_TIMEOUT_MS);
    if (value == null || value.isEmpty()) {
      return DEFAULT_ATTRIBUTE_POLL_TIMEOUT_MS;
    }
    return Long.parseLong(value);
  }

  public void setAttributePollTimeoutMs(long timeoutMs) {
    getConfig().put(ATTRIBUTE_POLL_TIMEOUT_MS, String.valueOf(timeoutMs));
  }

  /**
   * Get the polling interval in milliseconds between attribute retrieval attempts.
   * Default: 500ms
   */
  public long getAttributePollIntervalMs() {
    String value = getConfig().get(ATTRIBUTE_POLL_INTERVAL_MS);
    if (value == null || value.isEmpty()) {
      return DEFAULT_ATTRIBUTE_POLL_INTERVAL_MS;
    }
    return Long.parseLong(value);
  }

  @Override
  public String getClientSecret() {
    return getConfig().get(CLIENT_SECRET);
  }

  /**
   * Check if this is a production environment. Determined by the authorization URL.
   */
  public boolean isProduction() {
    String authUrl = getAuthorizationUrl();
    return authUrl != null && authUrl.contains("www.autenticacao.gov.pt");
  }

  /**
   * Validate the configuration.
   */
  public void validate() {
    if (getAuthorizationUrl() == null || getAuthorizationUrl().isEmpty()) {
      throw new IllegalArgumentException("Authorization URL is required");
    }
    if (getUserInfoUrl() == null || getUserInfoUrl().isEmpty()) {
      throw new IllegalArgumentException("UserInfo URL is required");
    }
    if (getClientId() == null || getClientId().isEmpty()) {
      throw new IllegalArgumentException("Client ID is required");
    }
  }
}

