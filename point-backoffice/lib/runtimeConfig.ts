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
  basePath: string;
  features: {
    enableUserManagement: boolean;
    enableContentManagement: boolean;
    enableAnalytics: boolean;
  };
  monitoring: {
    grafanaUrl: string;
    prometheusUrl: string;
    lokiUrl: string;
    umamiUrl?: string;
  };
  analytics?: {
    umamiUrl: string;
    websiteId: string;
  };
  quickLinks: {
    publicPortalUrl: string;
    analyticsPath: string;
    cmsPath: string;
  };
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
      // Use basePath from environment variable if available (for Next.js apps with basePath)
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
      const configPath = basePath ? `${basePath}/config.json` : '/config.json';

      const response = await fetch(configPath, {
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
          realm: 'point-backoffice',
          clientId: 'point-backoffice',
        },
        app: {
          name: 'PoInT Backoffice',
          version: '1.0.0',
        },
        basePath: '/backoffice',
        features: {
          enableUserManagement: true,
          enableContentManagement: true,
          enableAnalytics: true,
        },
        monitoring: {
          grafanaUrl: 'https://localhost/grafana/',
          prometheusUrl: 'https://localhost/prometheus',
          lokiUrl: 'https://localhost/loki',
          umamiUrl: 'https://localhost:8443',
        },
        analytics: {
          umamiUrl: 'https://localhost:8443',
          websiteId: '',
        },
        quickLinks: {
          publicPortalUrl: 'https://localhost',
          analyticsPath: '/dashboard/analytics',
          cmsPath: '/dashboard/cms',
        },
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

