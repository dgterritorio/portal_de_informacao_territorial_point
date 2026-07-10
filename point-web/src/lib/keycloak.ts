import Keycloak from 'keycloak-js';
import { loadRuntimeConfig } from './runtimeConfig';

// Keycloak configuration for point-web (frontend users)
// Uses dedicated 'point-frontend' realm by default
// Configuration is loaded from /config.json at runtime
let keycloakConfig: { url: string; realm: string; clientId: string } | null = null;

// Create Keycloak instance
let keycloakInstance: Keycloak | null = null;

/**
 * Load Keycloak configuration from runtime config
 */
async function loadKeycloakConfig() {
  if (!keycloakConfig) {
    const config = await loadRuntimeConfig();
    keycloakConfig = {
      url: config.keycloak.url,
      realm: config.keycloak.realm,
      clientId: config.keycloak.clientId,
    };
  }
  return keycloakConfig;
}

/**
 * Get or create Keycloak instance
 * Note: This should only be called after initKeycloak() has been called
 */
export const getKeycloak = (): Keycloak => {
  if (!keycloakInstance) {
    throw new Error('Keycloak not initialized. Call initKeycloak() first.');
  }
  return keycloakInstance;
};

/**
 * Initialize Keycloak
 */
export const initKeycloak = async (onAuthenticatedCallback?: () => void): Promise<boolean> => {
  // Load configuration first
  const config = await loadKeycloakConfig();

  // Create Keycloak instance if not already created
  if (!keycloakInstance) {
    keycloakInstance = new Keycloak(config);
  }

  console.log('🔐 Initializing Keycloak for point-web...');
  console.log('   Config:', config);

  try {
    const authenticated = await keycloakInstance.init({
      onLoad: 'check-sso',
      silentCheckSsoRedirectUri: typeof window !== 'undefined'
        ? window.location.origin + '/silent-check-sso.html'
        : undefined,
      pkceMethod: 'S256',
      checkLoginIframe: false,
    });

    console.log('✅ Keycloak initialized. Authenticated:', authenticated);

    if (authenticated) {
      console.log('   Token present:', !!keycloakInstance.token);
      console.log('   User:', keycloakInstance.tokenParsed?.preferred_username);
      console.log('   Roles:', keycloakInstance.tokenParsed?.realm_access?.roles);

      if (onAuthenticatedCallback) {
        onAuthenticatedCallback();
      }
    } else {
      console.log('⚠️  User is not authenticated');
    }

    // Setup token refresh
    keycloakInstance.onTokenExpired = () => {
      console.log('⏰ Token expired, refreshing...');
      keycloakInstance!.updateToken(30).catch(() => {
        console.error('❌ Failed to refresh token');
        keycloakInstance!.logout();
      });
    };

    return authenticated;
  } catch (error) {
    console.error('❌ Failed to initialize Keycloak:', error);
    return false;
  }
};

/**
 * Login with Keycloak
 */
export const login = (): void => {
  const keycloak = getKeycloak();
  keycloak.login();
};

/**
 * Logout from Keycloak
 */
export const logout = (): void => {
  const keycloak = getKeycloak();
  keycloak.logout();
};

/**
 * Get access token
 */
export const getToken = (): string | undefined => {
  const keycloak = getKeycloak();
  const token = keycloak.token;

  if (!token) {
    console.warn('⚠️  getToken() called but no token available. User authenticated:', keycloak.authenticated);
  }

  return token;
};

/**
 * Get user info from token
 */
export const getUserInfo = () => {
  const keycloak = getKeycloak();
  if (!keycloak.tokenParsed) {
    return null;
  }

  return {
    username: keycloak.tokenParsed.preferred_username,
    email: keycloak.tokenParsed.email,
    name: keycloak.tokenParsed.name,
    firstName: keycloak.tokenParsed.given_name,
    lastName: keycloak.tokenParsed.family_name,
    roles: keycloak.tokenParsed.realm_access?.roles || [],
  };
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = (): boolean => {
  const keycloak = getKeycloak();
  return keycloak.authenticated || false;
};

/**
 * Update token if needed
 */
export const updateToken = async (minValidity: number = 30): Promise<boolean> => {
  const keycloak = getKeycloak();
  try {
    return await keycloak.updateToken(minValidity);
  } catch (error) {
    console.error('Failed to update token:', error);
    return false;
  }
};

