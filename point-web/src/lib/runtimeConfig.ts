/**
 * Runtime Configuration Loader
 * 
 * This module loads configuration from /config.json at runtime instead of using
 * NEXT_PUBLIC_* environment variables that are baked in at build time.
 * 
 * This allows the same Docker image to be deployed to different environments
 * by simply mounting a different config.json file.
 */

export interface RuntimeConfig {
  apiBaseUrl: string;
  keycloak: {
    url: string;
    realm: string;
    clientId: string;
  };
  app: {
    name: string;
    version: string;
  };
  features: {
    enableUserRegistration: boolean;
    enableSearchHistory: boolean;
    enableMessages: boolean;
    enablePhoneNumber: boolean;
    enableEmailSmsNotifications: boolean;
  };
  map: {
    defaultCenter: {
      lat: number;
      lng: number;
    };
    defaultZoom: number;
  };
  analytics?: {
    umamiUrl: string;
    websiteId: string;
  };
  externalUrls: {
    snig: string;
    snigGeoportal: string;
    dgterritorio: string;
    dgterritorioObservatorio: string;
    mapaspt: string;
    bdnc: string;
    intelligt: string;
  };
  ootuBaseUrl: string;
}

let cachedConfig: RuntimeConfig | null = null;
let configPromise: Promise<RuntimeConfig> | null = null;

/**
 * Load runtime configuration from /config.json
 * Results are cached to avoid multiple fetches
 */
export async function loadRuntimeConfig(): Promise<RuntimeConfig> {
  // Return cached config if available
  if (cachedConfig) {
    return cachedConfig;
  }

  // Return existing promise if already loading
  if (configPromise) {
    return configPromise;
  }

  // Start loading config
  configPromise = (async () => {
    try {
      const response = await fetch('/config.json', {
        cache: 'no-store', // Don't cache to allow config updates
      });

      if (!response.ok) {
        throw new Error(`Failed to load config: ${response.status} ${response.statusText}`);
      }

      const config = await response.json();
      cachedConfig = config;
      return config;
    } catch (error) {
      console.error('Failed to load runtime config, using defaults:', error);
      
      // Fallback to defaults (for development)
      const defaultConfig: RuntimeConfig = {
        apiBaseUrl: 'https://localhost',
        keycloak: {
          url: 'https://localhost/auth',
          realm: 'point-frontend',
          clientId: 'point-web',
        },
        app: {
          name: 'PoInT',
          version: '1.0.0',
        },
        features: {
          enableUserRegistration: true,
          enableSearchHistory: true,
          enableMessages: true,
          enablePhoneNumber: true,
          enableEmailSmsNotifications: true,
        },
        map: {
          defaultCenter: {
            lat: 39.5,
            lng: -8.0,
          },
          defaultZoom: 7,
        },
        externalUrls: {
          snig: 'https://snig.dgterritorio.gov.pt',
          snigGeoportal: 'https://snig.dgterritorio.gov.pt/geoportal',
          dgterritorio: 'https://www.dgterritorio.gov.pt',
          dgterritorioObservatorio: 'https://www.dgterritorio.gov.pt/Observatorio',
          mapaspt: 'https://mapaspt.dgterritorio.gov.pt',
          bdnc: 'https://bndc.dgterritorio.gov.pt',
          intelligt: 'https://cdd.dgterritorio.gov.pt/dgt-fe/catalogos?language=pt',
        },
        ootuBaseUrl: 'https://ootu.dgterritorio.gov.pt',
      };
      
      cachedConfig = defaultConfig;
      return defaultConfig;
    } finally {
      configPromise = null;
    }
  })();

  return configPromise;
}

/**
 * Get cached config synchronously (only works after loadRuntimeConfig has been called)
 * Throws error if config hasn't been loaded yet
 */
export function getRuntimeConfig(): RuntimeConfig {
  if (!cachedConfig) {
    throw new Error('Runtime config not loaded yet. Call loadRuntimeConfig() first.');
  }
  return cachedConfig;
}

/**
 * Clear cached config (useful for testing)
 */
export function clearConfigCache(): void {
  cachedConfig = null;
  configPromise = null;
}

