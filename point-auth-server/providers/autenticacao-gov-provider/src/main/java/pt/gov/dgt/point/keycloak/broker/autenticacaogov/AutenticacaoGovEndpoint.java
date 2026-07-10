package pt.gov.dgt.point.keycloak.broker.autenticacaogov;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.ws.rs.FormParam;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import org.jboss.logging.Logger;
import org.keycloak.broker.provider.BrokeredIdentityContext;
import org.keycloak.broker.provider.UserAuthenticationIdentityProvider.AuthenticationCallback;
import org.keycloak.events.EventBuilder;
import org.keycloak.models.RealmModel;
import org.keycloak.services.ErrorPage;
import org.keycloak.services.messages.Messages;
import org.keycloak.sessions.AuthenticationSessionModel;

import java.io.IOException;

/**
 * Endpoint for handling Autenticação.Gov OAuth2 implicit flow callbacks.
 * <p>
 * Since the implicit flow returns the access_token in the URL fragment, we need a two-step process: 1. JavaScript extracts the token from the
 * fragment and sends it to this endpoint 2. This endpoint validates the token and completes the authentication
 */
public class AutenticacaoGovEndpoint {

  private static final Logger logger = Logger.getLogger(AutenticacaoGovEndpoint.class);

  private final AutenticacaoGovIdentityProvider provider;
  private final AutenticacaoGovIdentityProviderConfig config;
  private final AuthenticationCallback callback;
  private final RealmModel realm;
  private final EventBuilder event;

  public AutenticacaoGovEndpoint(AutenticacaoGovIdentityProvider provider,
      AutenticacaoGovIdentityProviderConfig config,
      AuthenticationCallback callback,
      RealmModel realm,
      EventBuilder event) {
    this.provider = provider;
    this.config = config;
    this.callback = callback;
    this.realm = realm;
    this.event = event;
  }

  /**
   * Handle the callback from Autenticação.Gov.
   * <p>
   * For implicit flow, the access_token is in the URL fragment and must be extracted by JavaScript and sent as a query parameter.
   */
  @GET
  @Path("/")
  public Response authResponse(@Context UriInfo uriInfo,
      @QueryParam("state") String state,
      @QueryParam("access_token") String accessToken,
      @QueryParam("error") String error,
      @QueryParam("error_description") String errorDescription,
      @QueryParam("client_id") String clientId,
      @QueryParam("tab_id") String tabId) {

    logger.infof("=== Autenticação.Gov Callback ===");
    logger.infof("Full URI: %s", uriInfo.getRequestUri());
    logger.infof("Query params: %s", uriInfo.getRequestUri().getQuery());
    logger.infof("State: %s", state);
    logger.infof("Client ID: %s", clientId);
    logger.infof("Tab ID: %s", tabId);
    logger.infof("Has access_token: %s", (accessToken != null));
    logger.infof("Access token length: %s", (accessToken != null ? accessToken.length() : 0));
    logger.infof("Error: %s", error);
    logger.infof("Error description: %s", errorDescription);

    // If no access token or state, return HTML page that extracts them from fragment
    // This is the first request where parameters are in the URL fragment (not sent to server)
    if (accessToken == null || accessToken.isEmpty() || state == null || state.isEmpty()) {
      logger.info("No access token or state in query params, returning fragment extractor page");
      return Response.ok(getFragmentExtractorHtml())
          .type("text/html; charset=UTF-8")
          .build();
    }

    // Delegate to common processing logic
    return processCallback(state, accessToken, error, errorDescription);
  }

  /**
   * Handle POST callback from the fragment extractor form.
   * This receives the access_token and state extracted from the URL fragment.
   */
  @POST
  @Path("/")
  public Response authResponsePost(@Context UriInfo uriInfo,
      @FormParam("state") String state,
      @FormParam("access_token") String accessToken,
      @FormParam("error") String error,
      @FormParam("error_description") String errorDescription) {

    logger.infof("=== Autenticação.Gov POST Callback ===");
    logger.infof("Full URI: %s", uriInfo.getRequestUri());
    logger.infof("State: %s", state);
    logger.infof("Has access_token: %s", (accessToken != null));
    logger.infof("Error: %s", error);

    // Delegate to the same logic as GET
    return processCallback(state, accessToken, error, errorDescription);
  }

  /**
   * Common processing logic for both GET and POST callbacks.
   */
  private Response processCallback(String state, String accessToken, String error, String errorDescription) {
    // Check for errors (error must be non-null AND non-empty)
    if (error != null && !error.isEmpty()) {
      logger.errorf("Authentication error from Autenticação.Gov: %s - %s", error, errorDescription);
      return ErrorPage.error(provider.getSession(), null, Response.Status.BAD_GATEWAY,
          Messages.IDENTITY_PROVIDER_UNEXPECTED_ERROR);
    }

    // If no access token or state, this shouldn't happen in POST
    if (accessToken == null || accessToken.isEmpty() || state == null || state.isEmpty()) {
      logger.error("Callback received without access_token or state");
      return ErrorPage.error(provider.getSession(), null, Response.Status.BAD_REQUEST,
          "Missing required parameters");
    }

    try {
      // Resolve the authentication session from the state parameter
      // This is critical - without it, IdentityBrokerService.authenticated() will NPE
      logger.info("Resolving authentication session from state parameter");
      AuthenticationSessionModel authSession = callback.getAndVerifyAuthenticationSession(state);
      provider.getSession().getContext().setAuthenticationSession(authSession);

      logger.infof("Fetching user info with access token: %s...", accessToken.substring(0, Math.min(10, accessToken.length())));

      // Fetch user info using the access token
      JsonNode userInfo = provider.fetchUserInfo(accessToken);
      logger.infof("Successfully fetched user info: %s", userInfo);

      // Extract identity from user info
      logger.info("Extracting identity from profile");
      BrokeredIdentityContext identity = provider.extractIdentityFromProfile(event, userInfo);
      identity.getContextData().put("ACCESS_TOKEN", accessToken);
      identity.setAuthenticationSession(authSession);

      logger.infof("Identity extracted - Username: %s, Email: %s",
          identity.getUsername(), identity.getEmail());

      // Complete the authentication
      logger.info("Calling authentication callback");
      Response response = callback.authenticated(identity);
      logger.infof("Authentication callback completed with status: %s",
          response != null ? response.getStatus() : "null");

      return response;

    } catch (WebApplicationException e) {
      logger.errorf("WebApplicationException: %s", e.getMessage(), e);
      return e.getResponse();
    } catch (IOException e) {
      logger.errorf(e, "Failed to fetch user info from Autenticação.Gov. Access token may be invalid or expired.");
      logger.errorf("UserInfo URL: %s", config.getUserInfoUrl());
      return ErrorPage.error(provider.getSession(), null, Response.Status.BAD_GATEWAY,
          Messages.IDENTITY_PROVIDER_UNEXPECTED_ERROR);
    } catch (Exception e) {
      logger.errorf(e, "Unexpected error processing authentication callback");
      logger.errorf("Exception type: %s", e.getClass().getName());
      logger.errorf("Exception message: %s", e.getMessage());
      if (e.getCause() != null) {
        logger.errorf("Caused by: %s - %s", e.getCause().getClass().getName(), e.getCause().getMessage());
      }
      return ErrorPage.error(provider.getSession(), null, Response.Status.INTERNAL_SERVER_ERROR,
          Messages.IDENTITY_PROVIDER_UNEXPECTED_ERROR);
    }
  }

  /**
   * Generate HTML page that extracts the access_token from URL fragment and submits it via POST form.
   */
  private String getFragmentExtractorHtml() {
    return """
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Autenticação.Gov - A processar...</title>
            <style>
                body {
                    font-family: 'Roboto', Arial, sans-serif;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100vh;
                    margin: 0;
                    background-color: #f5f5f5;
                }
                .loader {
                    text-align: center;
                }
                .spinner {
                    border: 4px solid #f3f3f3;
                    border-top: 4px solid #0073e6;
                    border-radius: 50%;
                    width: 40px;
                    height: 40px;
                    animation: spin 1s linear infinite;
                    margin: 0 auto 20px;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            </style>
        </head>
        <body>
            <div class="loader">
                <div class="spinner"></div>
                <p>A processar autenticação...</p>
            </div>
            <form id="callbackForm" method="POST" action="">
                <input type="hidden" name="state" id="stateInput" />
                <input type="hidden" name="access_token" id="accessTokenInput" />
                <input type="hidden" name="error" id="errorInput" />
                <input type="hidden" name="error_description" id="errorDescInput" />
            </form>
            <script>
                (function() {
                    console.log('Fragment extractor starting...');
                    console.log('Full URL:', window.location.href);
                    console.log('Fragment:', window.location.hash);
                    console.log('Query string:', window.location.search);

                    // Extract parameters from URL fragment
                    var fragment = window.location.hash.substring(1);
                    var fragmentParams = new URLSearchParams(fragment);

                    var accessToken = fragmentParams.get('access_token');
                    var fragmentState = fragmentParams.get('state');
                    var error = fragmentParams.get('error');
                    var errorDesc = fragmentParams.get('error_description');

                    console.log('Access token from fragment:', accessToken ? 'present' : 'missing');
                    console.log('State from fragment:', fragmentState);
                    console.log('Error from fragment:', error);

                    // Set form action to current path
                    var form = document.getElementById('callbackForm');
                    form.action = window.location.pathname + window.location.search;

                    // Populate form fields
                    if (fragmentState) {
                        document.getElementById('stateInput').value = fragmentState;
                    }
                    if (accessToken) {
                        document.getElementById('accessTokenInput').value = accessToken;
                    }
                    if (error) {
                        document.getElementById('errorInput').value = error;
                    }
                    if (errorDesc) {
                        document.getElementById('errorDescInput').value = errorDesc;
                    }

                    console.log('Submitting form to:', form.action);

                    // Submit the form
                    form.submit();
                })();
            </script>
        </body>
        </html>
        """;
  }
}

