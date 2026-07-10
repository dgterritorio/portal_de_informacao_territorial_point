package pt.gov.dgt.point.keycloak.broker.autenticacaogov;

import static pt.gov.dgt.point.keycloak.broker.autenticacaogov.AuthenticationAttributes.EMAIL;
import static pt.gov.dgt.point.keycloak.broker.autenticacaogov.AuthenticationAttributes.FIRST_NAME;
import static pt.gov.dgt.point.keycloak.broker.autenticacaogov.AuthenticationAttributes.LAST_NAME;
import static pt.gov.dgt.point.keycloak.broker.autenticacaogov.AuthenticationAttributes.MOBILE_PHONE;
import static pt.gov.dgt.point.keycloak.broker.autenticacaogov.AuthenticationAttributes.NIC;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriBuilder;
import java.io.IOException;
import java.net.URI;
import java.util.HashMap;
import java.util.Map;
import org.jboss.logging.Logger;
import org.keycloak.broker.provider.AbstractIdentityProvider;
import org.keycloak.broker.provider.AuthenticationRequest;
import org.keycloak.broker.provider.BrokeredIdentityContext;
import org.keycloak.broker.provider.IdentityBrokerException;
import org.keycloak.broker.provider.util.SimpleHttp;
import org.keycloak.events.EventBuilder;
import org.keycloak.models.FederatedIdentityModel;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.UserModel;

/**
 * Custom Identity Provider for Autenticação.Gov OAuth2 implicit flow.
 * <p>
 * This provider handles the OAuth2 implicit flow (response_type=token) used by Autenticação.Gov, which is not supported by Keycloak's standard OIDC
 * provider.
 * <p>
 * Flow: 1. Redirect user to Autenticação.Gov with response_type=token 2. Receive access_token in URL fragment (handled by JavaScript) 3. Call
 * UserInfo endpoint to get user attributes 4. Optionally call Attribute Manager APIs for additional attributes 5. Create/link Keycloak user
 */
public class AutenticacaoGovIdentityProvider extends AbstractIdentityProvider<AutenticacaoGovIdentityProviderConfig> {

  private static final Logger logger = Logger.getLogger(AutenticacaoGovIdentityProvider.class);
  private static final ObjectMapper mapper = new ObjectMapper();
  public static final String ATTRIBUTE_VALUE = "value";
  public static final String ATTRIBUTE_NAME = "name";

  public AutenticacaoGovIdentityProvider(KeycloakSession session, AutenticacaoGovIdentityProviderConfig config) {
    super(session, config);
    config.validate();
  }

  /**
   * Get the Keycloak session.
   */
  public KeycloakSession getSession() {
    return session;
  }

  @Override
  public Object callback(RealmModel realm, AuthenticationCallback callback, EventBuilder event) {
    return new AutenticacaoGovEndpoint(this, getConfig(), callback, realm, event);
  }

  @Override
  public Response performLogin(AuthenticationRequest request) {
    try {
      logger.infof("Initiating Autenticação.Gov login for realm: %s", request.getRealm().getName());

      URI authorizationUrl = createAuthorizationUrl(request);
      logger.debugf("Authorization URL: %s", authorizationUrl);

      return Response.seeOther(authorizationUrl).build();
    } catch (Exception e) {
      logger.error("Failed to create authorization URL", e);
      throw new IdentityBrokerException("Could not create authentication request.", e);
    }
  }

  /**
   * Create the authorization URL with response_type=token for implicit flow.
   */
  protected URI createAuthorizationUrl(AuthenticationRequest request) {
    String state = request.getState().getEncoded();
    String redirectUri = request.getRedirectUri();

    UriBuilder uriBuilder = UriBuilder.fromUri(getConfig().getAuthorizationUrl())
        .queryParam("response_type", "token")  // Implicit flow
        .queryParam("client_id", getConfig().getClientId())
        .queryParam("redirect_uri", redirectUri)
        .queryParam("state", state)
        .queryParam("scope", getConfig().getDefaultScope());

    return uriBuilder.build();
  }

  /**
   * Fetch user profile from UserInfo endpoint using the access token. Autenticação.Gov returns attributes as an array of objects with format:
   * [{"name":"http://interop.gov.pt/MDC/Cidadao/NIC","value":"32266615","state":"Available"}]
   */
  protected BrokeredIdentityContext extractIdentityFromProfile(EventBuilder event, JsonNode profile) {
    logger.infof("Extracting identity from profile: %s", profile);

    // Extract NIC - this is the only mandatory attribute
    String nic = getAttributeValue(profile, NIC);
    logger.debugf("NIC: %s", nic);

    if (nic == null || nic.isEmpty()) {
      logger.error("Missing required 'NIC' attribute in user profile. Profile: " + profile);
      throw new IdentityBrokerException("Missing required 'NIC' attribute in user profile");
    }

    // Use NIC_ENC as the subject/username since it's the unique identifier
    BrokeredIdentityContext user = new BrokeredIdentityContext(nic, getConfig());

    // Extract optional attributes
    String nomeCompleto = getAttributeValue(profile, AuthenticationAttributes.FIRST_NAME);
    String email = getAttributeValue(profile, EMAIL);
    String mobilePhone = getAttributeValue(profile, MOBILE_PHONE);

    logger.debugf("User attributes - NIC: %s, Nome: %s, Email: %s, Mobile: %s",
        nic, nomeCompleto, email, mobilePhone);

    user.setUsername(nic);
    user.setEmail(email);

    // Parse full name into first and last name if available
    if (nomeCompleto != null && !nomeCompleto.isEmpty()) {
      user.setName(nomeCompleto);
      String[] nameParts = nomeCompleto.split(" ", 2);
      if (nameParts.length > 0) {
        user.setFirstName(nameParts[0]);
      }
      if (nameParts.length > 1) {
        user.setLastName(nameParts[1]);
      }
    }

    // Store the complete profile for attribute mapping
    user.setContextData(new HashMap<>());
    user.getContextData().put("PROFILE", profile);

    // Extract custom attributes (NIC_ENC, mobile phone, etc.)
    extractCustomAttributes(user, profile);

    user.setIdp(this);

    logger.infof("Identity extraction complete for user: %s", nic);

    return user;
  }

  /**
   * Extract custom Autenticação.Gov attributes from the array format.
   */
  protected void extractCustomAttributes(BrokeredIdentityContext user, JsonNode profile) {
    // Extract encrypted NIC (NICCifrado)
    String nicCifrado = getAttributeValue(profile, NIC);
    if (nicCifrado != null && !nicCifrado.isEmpty()) {
      user.setUserAttribute(UserAttributes.NIC_ENC, nicCifrado);
      logger.debugf("Extracted NIC Cifrado: %s", nicCifrado);
    }

    // Extract full name
    String nomeCompleto = getAttributeValue(profile, AuthenticationAttributes.FIRST_NAME);
    if (nomeCompleto != null && !nomeCompleto.isEmpty()) {
      user.setUserAttribute(UserAttributes.FIRST_NAME, nomeCompleto);
      logger.debugf("Extracted Nome Completo: %s", nomeCompleto);
    }

    // Extract email
    String email = getAttributeValue(profile, EMAIL);
    if (email != null && !email.isEmpty()) {
      user.setUserAttribute(UserAttributes.EMAIL, email);
      logger.debugf("Extracted Email: %s", email);
    }

    // Extract last name
    String lastName = getAttributeValue(profile, LAST_NAME);
    if (lastName != null && !lastName.isEmpty()) {
      user.setUserAttribute(UserAttributes.LAST_NAME, lastName);
      logger.debugf("Extracted Last Name: %s", lastName);
    }

    // Extract mobile phone
    String mobilePhone = getAttributeValue(profile, MOBILE_PHONE);
    if (mobilePhone != null && !mobilePhone.isEmpty()) {
      user.setUserAttribute(UserAttributes.MOBILE_PHONE, mobilePhone);
      logger.debugf("Extracted Mobile Phone: %s", mobilePhone);
    }
  }

  /**
   * Fetch user info from the AttributeManager endpoint using the two-step process with polling:
   * 1. POST request to get authenticationContextId
   * 2. Poll GET requests until attributes are Available (max configurable timeout, default 8 seconds)
   */
  protected JsonNode fetchUserInfo(String accessToken) throws IOException {
    String attributeManagerUrl = getConfig().getUserInfoUrl();
    long pollTimeoutMs = getConfig().getAttributePollTimeoutMs();
    long pollIntervalMs = getConfig().getAttributePollIntervalMs();

    logger.infof("Fetching user info from: %s (poll timeout: %dms, interval: %dms)",
        attributeManagerUrl, pollTimeoutMs, pollIntervalMs);
    logger.debugf("Using access token: %s...", accessToken.substring(0, Math.min(10, accessToken.length())));

    try {
      // Step 1: POST request to get authenticationContextId
      logger.info("Step 1: Sending POST request to get authenticationContextId");
      Map<String, Object> requestBody = new HashMap<>();
      requestBody.put("token", accessToken);
      requestBody.put("attributesName", java.util.Arrays.asList(
          NIC,
          FIRST_NAME,
          LAST_NAME,
          EMAIL,
          MOBILE_PHONE
      ));

      logger.debugf("POST request body: %s", mapper.writeValueAsString(requestBody));

      SimpleHttp.Response postResponse = SimpleHttp.doPost(attributeManagerUrl, session)
          .header("Content-Type", "application/json")
          .json(requestBody)
          .asResponse();

      int postStatus = postResponse.getStatus();
      logger.infof("POST response status: %d", postStatus);

      if (postStatus != 200) {
        String responseBody = postResponse.asString();
        logger.errorf("POST request failed with status: %d", postStatus);
        logger.errorf("Response body: %s", responseBody);
        throw new IdentityBrokerException("Failed to get authenticationContextId. Status: " + postStatus + ", Body: " + responseBody);
      }

      String postResponseBody = postResponse.asString();
      logger.debugf("POST response body: %s", postResponseBody);

      // Parse response to extract authenticationContextId
      JsonNode postResponseJson = mapper.readTree(postResponseBody);
      String authenticationContextId = postResponseJson.get("authenticationContextId").asText();
      logger.infof("Received authenticationContextId: %s", authenticationContextId);

      // Step 2: Poll GET requests until no attributes are Pending, or timeout
      logger.info("Step 2: Polling GET request to retrieve user attributes");
      String getUrl = String.format("%s?token=%s&authenticationContextId=%s",
          attributeManagerUrl, accessToken, authenticationContextId);
      logger.debugf("GET request URL: %s", getUrl);

      long startTime = System.currentTimeMillis();
      int pollCount = 0;
      JsonNode lastAttributesJson = null;

      while (System.currentTimeMillis() - startTime < pollTimeoutMs) {
        pollCount++;

        SimpleHttp.Response getResponse = SimpleHttp.doGet(getUrl, session)
            .asResponse();

        int getStatus = getResponse.getStatus();
        logger.debugf("GET response status: %d (poll #%d)", getStatus, pollCount);

        if (getStatus != 200) {
          String responseBody = getResponse.asString();
          logger.errorf("GET request failed with status: %d", getStatus);
          logger.errorf("Response body: %s", responseBody);
          throw new IdentityBrokerException("Failed to fetch user attributes. Status: " + getStatus + ", Body: " + responseBody);
        }

        String getResponseBody = getResponse.asString();
        logger.debugf("GET response body: %s", getResponseBody);

        lastAttributesJson = mapper.readTree(getResponseBody);

        // Stop polling when no attributes are still Pending (all are either Available or NotAvailable)
        if (!hasPendingAttributes(lastAttributesJson)) {
          logger.infof("No more Pending attributes after %d polls — proceeding with settled attributes", pollCount);
          return lastAttributesJson;
        }

        // On the first poll, if NIC is already available, skip further polling for returning users.
        // Returning users are already registered in Keycloak — we only need the NIC to identify them.
        // Any attribute updates are applied by updateBrokeredUser on every login.
        if (pollCount == 1) {
          String nicValue = getAttributeValue(lastAttributesJson, NIC);
          if (nicValue != null && isReturningUser(nicValue)) {
            logger.debugf("Returning user detected (NIC: %s) — skipping attribute polling", nicValue);
            return lastAttributesJson;
          }
        }

        // Check if timeout would be exceeded by next poll
        if (System.currentTimeMillis() + pollIntervalMs > startTime + pollTimeoutMs) {
          break;
        }

        logger.debugf("Some attributes still Pending, waiting %dms before next poll", pollIntervalMs);
        try {
          Thread.sleep(pollIntervalMs);
        } catch (InterruptedException e) {
          Thread.currentThread().interrupt();
          throw new IOException("Poll interrupted", e);
        }
      }

      // Timeout reached — check if NIC is at least available in last known response
      logger.warnf("Poll timeout reached after %d polls (%dms). Checking available attributes.",
          pollCount, pollTimeoutMs);

      if (lastAttributesJson != null && getAttributeValue(lastAttributesJson, NIC) != null) {
        logger.warnf("NIC is available despite timeout, proceeding with partially-available attributes");
        return lastAttributesJson;
      }

      // Try one final GET to get the most recent response
      SimpleHttp.Response finalResponse = SimpleHttp.doGet(getUrl, session).asResponse();
      String finalResponseBody = finalResponse.asString();
      logger.warnf("Final response body on timeout: %s", finalResponseBody);

      JsonNode finalAttributes = mapper.readTree(finalResponseBody);

      // Check if NIC is available even if others are not
      if (getAttributeValue(finalAttributes, NIC) != null) {
        logger.warnf("NIC_ENC is available in final response despite timeout, proceeding with available attributes");
        return finalAttributes;
      }

      throw new IdentityBrokerException(
          "Timeout waiting for attributes. NIC not available after " + pollCount + " polls over " + pollTimeoutMs + "ms");

    } catch (IOException e) {
      logger.errorf(e, "IOException while fetching user info from: %s", attributeManagerUrl);
      throw e;
    } catch (Exception e) {
      logger.errorf(e, "Unexpected error while fetching user info from: %s", attributeManagerUrl);
      throw new IOException("Failed to fetch user info", e);
    }
  }

  /**
   * Check if any attributes in the response still have state "Pending".
   * <p>
   * "Pending" means the attribute is still being retrieved and we should keep polling.
   * "NotAvailable" means the attribute definitively cannot be obtained — we should stop waiting
   * and let the user complete their profile during registration.
   * "Available" means the attribute was successfully retrieved.
   *
   * @return true if at least one attribute is still Pending, false if all are settled (Available or NotAvailable)
   */
  protected boolean hasPendingAttributes(JsonNode attributesJson) {
    if (attributesJson == null || !attributesJson.isArray()) {
      return false;
    }

    for (JsonNode attribute : attributesJson) {
      if (!attribute.has("state")) {
        continue; // Skip attributes without state field
      }
      String state = attribute.get("state").asText();
      if ("Pending".equals(state)) {
        logger.debugf("Attribute '%s' is still Pending",
            attribute.has("name") ? attribute.get("name").asText() : "unknown");
        return true;
      }
    }
    return false;
  }

  protected String getAttributeValue(JsonNode profile, String attributeName) {
    if (profile == null || !profile.isArray()) {
      return null;
    }

    // Iterate through the array to find the attribute with matching name
    for (JsonNode attribute : profile) {
      if (attribute.has(ATTRIBUTE_NAME) && attribute.get(ATTRIBUTE_NAME).asText().equals(attributeName) && attribute.has(ATTRIBUTE_VALUE)
          && !attribute.get(ATTRIBUTE_VALUE).isNull()) {
        return attribute.get(ATTRIBUTE_VALUE).asText();
      }

    }

    return null;
  }

  @Override
  public Response retrieveToken(KeycloakSession session, FederatedIdentityModel identity) {
    // Not applicable for implicit flow - tokens are not stored
    return Response.ok(identity.getToken()).build();
  }

  @Override
  public void preprocessFederatedIdentity(KeycloakSession session, RealmModel realm, BrokeredIdentityContext context) {
    // Hook for pre-processing federated identity
    logger.debugf("Preprocessing federated identity for user: %s", context.getUsername());
  }

  @Override
  public void updateBrokeredUser(KeycloakSession session, RealmModel realm,
      org.keycloak.models.UserModel user, BrokeredIdentityContext context) {
    // Update existing user attributes
    logger.debugf("Updating brokered user: %s", user.getUsername());

    // Update email
    if (context.getEmail() != null) {
      user.setEmail(context.getEmail());
    }

    // Update first name
    if (context.getFirstName() != null) {
      user.setFirstName(context.getFirstName());
    }

    // Update last name
    if (context.getLastName() != null) {
      user.setLastName(context.getLastName());
    }

    // Update custom attributes
    if (context.getUserAttribute(UserAttributes.FIRST_NAME) != null) {
      user.setSingleAttribute(UserAttributes.FIRST_NAME, context.getUserAttribute(UserAttributes.FIRST_NAME));
    }

    if (context.getUserAttribute(UserAttributes.EMAIL) != null) {
      user.setSingleAttribute(UserAttributes.EMAIL, context.getUserAttribute(UserAttributes.EMAIL));
    }

    if (context.getUserAttribute(UserAttributes.NIC_ENC) != null) {
      user.setSingleAttribute(UserAttributes.NIC_ENC, context.getUserAttribute(UserAttributes.NIC_ENC));
    }

    if (context.getUserAttribute(UserAttributes.LAST_NAME) != null) {
      user.setSingleAttribute(UserAttributes.LAST_NAME, context.getUserAttribute(UserAttributes.LAST_NAME));
    }

    if (context.getUserAttribute(UserAttributes.MOBILE_PHONE) != null) {
      user.setSingleAttribute(UserAttributes.MOBILE_PHONE, context.getUserAttribute(UserAttributes.MOBILE_PHONE));
    }
  }

  /**
   * Check if a user with the given NIC already exists and is linked to this provider.
   * If so, we can skip polling for additional attributes as they will be updated by updateBrokeredUser.
   */
  protected boolean isReturningUser(String nic) {
    if (session == null || session.getContext() == null || session.getContext().getRealm() == null) {
      logger.warn("Keycloak session or realm not available - cannot check for returning user");
      return false;
    }

    RealmModel realm = session.getContext().getRealm();
    FederatedIdentityModel federatedIdentity = new FederatedIdentityModel(getConfig().getAlias(), nic, null);
    UserModel user = session.users().getUserByFederatedIdentity(realm, federatedIdentity);

    return user != null;
  }
}

