import Keycloak from 'keycloak-js';
import { loadRuntimeConfig } from './runtimeConfig';

// Keycloak configuration for point-backoffice (admin users)
// Uses dedicated 'point-backoffice' realm by default
// Configuration is loaded from /config.json at runtime
let keycloakConfig: { url: string; realm: string; clientId: string } | null = null;
let basePath: string | null = null;

// Create Keycloak instance
let keycloakInstance: Keycloak | null = null;
let isInitialized = false;
let initializationPromise: Promise<boolean> | null = null;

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
    basePath = config.basePath;
  }
  return { keycloakConfig, basePath };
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
 * Check if Keycloak is already initialized
 */
export const isKeycloakInitialized = (): boolean => {
  return isInitialized;
};

/**
 * Initialize Keycloak
 * Returns cached result if already initialized
 */
export const initKeycloak = async (onAuthenticatedCallback?: () => void): Promise<boolean> => {
  // If already initialized, just call the callback if authenticated and return
  if (isInitialized && keycloakInstance) {
    console.log('🔐 Keycloak already initialized, reusing existing session');
    if (keycloakInstance.authenticated && onAuthenticatedCallback) {
      onAuthenticatedCallback();
    }
    return keycloakInstance.authenticated || false;
  }

  // If initialization is in progress, wait for it
  if (initializationPromise) {
    console.log('🔐 Keycloak initialization in progress, waiting...');
    const result = await initializationPromise;
    if (keycloakInstance && keycloakInstance.authenticated && onAuthenticatedCallback) {
      onAuthenticatedCallback();
    }
    return result;
  }

  console.log('🔐 Initializing Keycloak for point-backoffice...');

  // Create the initialization promise
  initializationPromise = (async () => {
    try {
      // Load configuration first
      const { keycloakConfig: config, basePath: configBasePath } = await loadKeycloakConfig();

      console.log('   Config:', config);

      // Create Keycloak instance if not already created
      if (!keycloakInstance) {
        keycloakInstance = new Keycloak(config);
      }

      const authenticated = await keycloakInstance.init({
        onLoad: 'check-sso',
        silentCheckSsoRedirectUri: typeof window !== 'undefined'
          ? window.location.origin + configBasePath + '/silent-check-sso.html'
          : undefined,
        pkceMethod: 'S256',
        checkLoginIframe: false,
      });

      isInitialized = true;
      console.log('✅ Keycloak initialized. Authenticated:', authenticated);

      if (authenticated) {
        console.log('   Token present:', !!keycloakInstance.token);
        console.log('   Token (first 50 chars):', keycloakInstance.token?.substring(0, 50));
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
      initializationPromise = null; // Allow retry on failure
      return false;
    }
  })();

  return initializationPromise;
};

/**
 * Login with Keycloak
 */
export const login = (): void => {
  const keycloak = getKeycloak();
  const configBasePath = basePath || '';
  keycloak.login({
    redirectUri: typeof window !== 'undefined'
      ? window.location.origin + configBasePath + '/'
      : undefined,
  });
};

/**
 * Logout from Keycloak
 */
export const logout = (): void => {
  const keycloak = getKeycloak();
  const configBasePath = basePath || '';
  keycloak.logout({
    redirectUri: typeof window !== 'undefined'
      ? window.location.origin + configBasePath + '/'
      : undefined,
  });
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
    roles: keycloak.tokenParsed.realm_access?.roles || [],
  };
};

/**
 * Check if user has a specific role
 */
export const hasRole = (role: string): boolean => {
  const keycloak = getKeycloak();
  return keycloak.hasRealmRole(role);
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

export default getKeycloak;

