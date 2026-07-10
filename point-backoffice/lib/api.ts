import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { getToken, updateToken } from './keycloak';
import { loadRuntimeConfig } from './runtimeConfig';

let API_URL: string | null = null;

/**
 * Get API URL from runtime config
 */
async function getApiUrl(): Promise<string> {
  if (!API_URL) {
    const config = await loadRuntimeConfig();
    API_URL = config.apiBaseUrl;
  }
  return API_URL;
}

// Create axios instance (baseURL will be set dynamically in interceptor)
const apiClient: AxiosInstance = axios.create({
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token and set baseURL
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    // Ensure API URL is loaded
    const apiUrl = await getApiUrl();

    // Set baseURL if not already set
    if (!config.baseURL) {
      config.baseURL = apiUrl;
    }

    // Use Keycloak token
    await updateToken(30); // Refresh token if it expires in less than 30 seconds
    const token = getToken();

    console.log('Request interceptor - Token:', token ? 'Present' : 'Missing');
    console.log('Request URL:', config.url);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('Authorization header set');
    } else {
      console.log('No token or headers available');
    }
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    console.error('Response error:', error.response?.status, error.response?.data);
    console.error('Error config:', error.config?.url);

    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // If error is 401, Keycloak token might be expired
    // Keycloak handles token refresh automatically via updateToken()
    if (error.response?.status === 401) {
      console.error('401 Unauthorized - Token may be expired or invalid');
      // Redirect to login (Keycloak will handle re-authentication)
      if (typeof window !== 'undefined') {
        const config = await loadRuntimeConfig();
        const basePath = config.basePath || '';
        window.location.href = `${basePath}/login`;
      }
    }

    // If error is 403, log it
    if (error.response?.status === 403) {
      console.error('403 Forbidden - User does not have permission');
      console.error('Request URL:', originalRequest.url);
      console.error('Request headers:', originalRequest.headers);
    }

    return Promise.reject(error);
  }
);

// Auth API - No longer needed with Keycloak, but kept for backward compatibility
// Authentication is now handled by Keycloak directly
export const authApi = {
  login: async () => {
    throw new Error('Legacy login is no longer supported. Please use Keycloak authentication.');
  },

  logout: async () => {
    throw new Error('Legacy logout is no longer supported. Please use Keycloak logout.');
  },

  refreshToken: async () => {
    throw new Error('Legacy token refresh is no longer supported. Keycloak handles token refresh automatically.');
  },
};

// Analytics API (renamed to /stats to avoid ad blocker issues)
export const analyticsApi = {
  getSearchAnalytics: async (days: number = 7) => {
    // Backend expects startDate and endDate, not days
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    console.log('getSearchAnalytics - API_URL:', API_URL);
    console.log('getSearchAnalytics - startDate:', startDate.toISOString());
    console.log('getSearchAnalytics - endDate:', endDate.toISOString());

    const response = await apiClient.get('/api/admin/stats/searches', {
      params: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
    });
    console.log('getSearchAnalytics - response:', response.data);
    return response.data;
  },

  getTopQueries: async (limit: number = 10, days: number = 7) => {
    // Backend expects startDate and endDate, not days
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const response = await apiClient.get('/api/admin/stats/top-queries', {
      params: {
        limit,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
    });
    return response.data;
  },

  getPerformanceMetrics: async (days: number = 7) => {
    // Backend expects startDate and endDate, not days
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const response = await apiClient.get('/api/admin/stats/performance', {
      params: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
    });
    return response.data;
  },

  getGeoDistribution: async (topN: number = 10, days: number = 7) => {
    // Backend expects startDate and endDate, not days
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const response = await apiClient.get('/api/admin/stats/geo-distribution', {
      params: {
        topN,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
    });
    return response.data;
  },
};

// User Management API - REMOVED
// All user management is now handled by Keycloak
// To manage users, access Keycloak Admin Console at:
// http://localhost:8180/admin/master/console/#/point/users

// Drupal CMS API

// =========================================================================
// Catalog Resource Types (V15 model)
// =========================================================================

export type EstadoRecurso = 'ATIVO' | 'RASCUNHO' | 'INATIVO';
export type Idioma = 'PT' | 'EN';
export type Prioridade = 'ALTA' | 'MEDIA' | 'BAIXA';

export interface CatalogVocabularyDto {
  vocabularyType: string;
  value: string;
  labelPt: string;
  labelEn: string;
}

export interface CatalogResource {
  id: number;
  estado: EstadoRecurso;
  idioma: Idioma;
  titulo: string;
  sigla?: string;
  descricaoCurta?: string;
  useEsteRecursoPara?: string;
  temas?: string[];
  tipoConteudo?: string;
  sistemaFonte?: string[];
  ambitoTerritorial?: string;
  publicoAlvo?: string[];
  necessidadesUtilizador?: string[];
  perguntasAssociadas?: string[];
  palavrasChave?: string[];
  linkPrincipal?: string;
  linkMapa?: string;
  linkDownload?: string;
  linkMetadados?: string;
  linkApiServico?: string;
  linkDocumentacao?: string;
  disponibilidadeAcesso?: string[];
  prioridade: Prioridade;
  badgeTexto?: string;
  imagemUrl?: string;
  imagemAltText?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface CreateCatalogResourceRequest {
  estado?: EstadoRecurso;
  idioma?: Idioma;
  titulo: string;
  sigla?: string;
  descricaoCurta?: string;
  useEsteRecursoPara?: string;
  temas?: string[];
  tipoConteudo?: string;
  sistemaFonte?: string[];
  ambitoTerritorial?: string;
  publicoAlvo?: string[];
  necessidadesUtilizador?: string[];
  perguntasAssociadas?: string[];
  palavrasChave?: string[];
  linkPrincipal?: string;
  linkMapa?: string;
  linkDownload?: string;
  linkMetadados?: string;
  linkApiServico?: string;
  linkDocumentacao?: string;
  disponibilidadeAcesso?: string[];
  prioridade?: Prioridade;
  badgeTexto?: string;
  imagemUrl?: string;
  imagemAltText?: string;
}

export interface UpdateCatalogResourceRequest {
  estado?: EstadoRecurso;
  idioma?: Idioma;
  titulo?: string;
  sigla?: string;
  descricaoCurta?: string;
  useEsteRecursoPara?: string;
  temas?: string[];
  tipoConteudo?: string;
  sistemaFonte?: string[];
  ambitoTerritorial?: string;
  publicoAlvo?: string[];
  necessidadesUtilizador?: string[];
  perguntasAssociadas?: string[];
  palavrasChave?: string[];
  linkPrincipal?: string;
  linkMapa?: string;
  linkDownload?: string;
  linkMetadados?: string;
  linkApiServico?: string;
  linkDocumentacao?: string;
  disponibilidadeAcesso?: string[];
  prioridade?: Prioridade;
  badgeTexto?: string;
  imagemUrl?: string;
  imagemAltText?: string;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

// =========================================================================
// Catalog API (Admin endpoints — V15 model)
// =========================================================================
export const catalogApi = {
  // Get all catalog resources with pagination and optional estado/idioma filter
  getEntries: async (
    page: number = 0,
    size: number = 20,
    estado?: EstadoRecurso,
    idioma?: Idioma,
    query?: string,
    sortBy?: string,
    sortDir?: string,
  ): Promise<Page<CatalogResource>> => {
    const response = await apiClient.get('/api/admin/catalog', {
      params: { page, size, estado, idioma, query, sortBy, sortDir },
    });
    return response.data;
  },

  // Get single catalog resource by ID
  getEntryById: async (id: number): Promise<CatalogResource> => {
    const response = await apiClient.get(`/api/admin/catalog/${id}`);
    return response.data;
  },

  // Create new catalog resource
  createEntry: async (entry: CreateCatalogResourceRequest): Promise<CatalogResource> => {
    const response = await apiClient.post('/api/admin/catalog', entry);
    return response.data;
  },

  // Update catalog resource
  updateEntry: async (id: number, entry: UpdateCatalogResourceRequest): Promise<CatalogResource> => {
    const response = await apiClient.put(`/api/admin/catalog/${id}`, entry);
    return response.data;
  },

  // Delete catalog resource
  deleteEntry: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/admin/catalog/${id}`);
  },

  // Duplicate catalog resource — creates a copy with estado=RASCUNHO and title prefixed with "Cópia de "
  duplicateEntry: async (id: number): Promise<CatalogResource> => {
    const response = await apiClient.post(`/api/admin/catalog/${id}/duplicate`);
    return response.data;
  },

  // Export catalog resources as CSV file download
  exportToCsv: async (idioma?: Idioma, query?: string): Promise<void> => {
    const response = await apiClient.get('/api/admin/catalog/export/csv', {
      params: { idioma, query },
      responseType: 'blob',
    });
    // Extract filename from Content-Disposition header, or use a default
    const contentDisposition = response.headers['content-disposition'];
    let filename = 'catalog_export.csv';
    if (contentDisposition) {
      const match = contentDisposition.match(/filename="?([^"]+)"?/);
      if (match) filename = match[1];
    }
    // Create a download link and trigger the browser download
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  // Get filter metadata — returns vocabulary DTOs with i18n labels
  getFilterTemas: async (): Promise<CatalogVocabularyDto[]> => {
    const response = await apiClient.get('/api/admin/catalog/filters/temas');
    return response.data;
  },

  getFilterTiposConteudo: async (): Promise<CatalogVocabularyDto[]> => {
    const response = await apiClient.get('/api/admin/catalog/filters/tipos-conteudo');
    return response.data;
  },

  getFilterSistemasFonte: async (): Promise<CatalogVocabularyDto[]> => {
    const response = await apiClient.get('/api/admin/catalog/filters/sistemas-fonte');
    return response.data;
  },

  getFilterPublicosAlvo: async (): Promise<CatalogVocabularyDto[]> => {
    const response = await apiClient.get('/api/admin/catalog/filters/publicos-alvo');
    return response.data;
  },

  getFilterAmbitosTerritoriais: async (): Promise<CatalogVocabularyDto[]> => {
    const response = await apiClient.get('/api/admin/catalog/filters/ambitos-territoriais');
    return response.data;
  },
};

// =========================================================================
// Catalog Images API — stored in database (BYTEA), max 2 MB per image
// =========================================================================
export interface CatalogImage {
  id: string;
  originalFilename: string;
  contentType: string;
  fileSizeBytes: number;
  createdAt: string;
  createdBy: string;
}

export const catalogImagesApi = {
  // List uploaded images (metadata only, no binary data)
  listImages: async (page: number = 0, size: number = 20): Promise<Page<CatalogImage>> => {
    const response = await apiClient.get('/api/admin/catalog/images', {
      params: { page, size }
    });
    return response.data;
  },

  // Upload a new image (JPEG, PNG, WebP; max 2 MB)
  uploadImage: async (file: File): Promise<CatalogImage> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/api/admin/catalog/images/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Get image metadata by ID (no binary data)
  getImageById: async (id: string): Promise<CatalogImage> => {
    const response = await apiClient.get(`/api/admin/catalog/images/${encodeURIComponent(id)}`);
    return response.data;
  },

  // Serve raw image bytes — returns a relative URL that renders directly in <img> tags
  getImageFileUrl: (id: string): string => {
    // Public endpoint, no auth needed; relative path works through nginx proxy
    return `/api/admin/catalog/images/${encodeURIComponent(id)}/file`;
  },

  // Delete an image by ID
  deleteImage: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/admin/catalog/images/${encodeURIComponent(id)}`);
  },
};

// Crawler Service API (proxied through /api/crawler/*)
export interface SiteConfig {
  name: string;
  url: string;
  allowed_domain: string;
}

export const DEFAULT_SITES: SiteConfig[] = [
  { name: 'DGT',        url: 'https://www.dgterritorio.gov.pt/',                                               allowed_domain: 'dgterritorio.gov.pt' },
  // { name: 'SNIG',       url: 'https://snig.dgterritorio.gov.pt/',                                              allowed_domain: 'dgterritorio.gov.pt' },
  // { name: 'SNIC',       url: 'https://www.dgterritorio.gov.pt/snic',                                           allowed_domain: 'dgterritorio.gov.pt' },
  // { name: 'SNIT',       url: 'https://snit-sgt.dgterritorio.gov.pt',                                           allowed_domain: 'dgterritorio.gov.pt' },
  // { name: 'SMOT',       url: 'https://smos.dgterritorio.gov.pt/',                                              allowed_domain: 'dgterritorio.gov.pt' },
  // { name: 'OOTU',       url: 'https://www.dgterritorio.gov.pt/Observatorio',                                   allowed_domain: 'dgterritorio.gov.pt' },
  // { name: 'InterGeoPT', url: 'https://ogcapi.dgterritorio.gov.pt/',                                            allowed_domain: 'dgterritorio.gov.pt' },
  // { name: 'BNDC',       url: 'https://www.dgterritorio.gov.pt/cartografia/cartografia-topografica/bdnc',       allowed_domain: 'dgterritorio.gov.pt' },
  // { name: 'CDD',        url: 'https://cdd.dgterritorio.gov.pt/dgt-fe',                                         allowed_domain: 'dgterritorio.gov.pt' },
];

export interface CrawlerStatus {
  phase: string;
  started_at: string | null;
  ended_at: string | null;
  error: string | null;
  pages_embedded_last_run: number;
  chunks_created_last_run: number;
  current_site?: string | null;
  current_site_index?: number;
  total_sites?: number;
  // Current DB totals — always accurate, not per-run deltas
  pages_total: number;
  pages_embedded_total: number;
  chunks_total: number;
}

export interface CrawlerRunSite {
  id: number;
  site_index: number;
  site_name: string;
  site_url: string;
  status: string;          // 'running' | 'completed' | 'failed' | 'stopped'
  started_at: string | null;
  ended_at: string | null;
  pages_crawled: number;
  error_message: string | null;
}

export interface CrawlerRun {
  id: number;
  run_type: string;        // 'full' | 'embed_only'
  status: string;          // 'running' | 'completed' | 'failed' | 'stopped'
  started_at: string | null;
  ended_at: string | null;
  total_sites: number;
  current_site: string | null;
  current_site_index: number;
  pages_crawled: number;
  pages_embedded: number;
  chunks_created: number;
  error_message: string | null;
  sites: CrawlerRunSite[];
}

export interface CrawlerStartRequest {
  /** List of sites to crawl. Omit to crawl all DEFAULT_SITES. */
  sites?: SiteConfig[];
  follow_external?: boolean;
  external_max_depth?: number;
  /** Backward-compat single-site params */
  start_url?: string;
  allowed_domain?: string;
}

// Crawler calls target the backoffice's own Next.js API routes (server-side proxy),
// NOT the external integration-service API. We use the basePath so requests go to
// e.g. /backoffice/api/crawler/* which the backoffice proxies to point-intelligence:8000.
const crawlerBasePath = (process.env.NEXT_PUBLIC_BASE_PATH || '') + '/api/crawler';

export const crawlerApi = {
  getHealth: async (): Promise<{ status: string; phase: string }> => {
    const res = await fetch(`${crawlerBasePath}/health`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Crawler health: ${res.status}`);
    return res.json();
  },

  getStatus: async (): Promise<CrawlerStatus> => {
    const res = await fetch(`${crawlerBasePath}/status`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Crawler status: ${res.status}`);
    return res.json();
  },

  start: async (params?: CrawlerStartRequest): Promise<{ message: string }> => {
    const res = await fetch(`${crawlerBasePath}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params || {}),
    });
    if (!res.ok) throw new Error(`Crawler start: ${res.status}`);
    return res.json();
  },

  reindex: async (): Promise<{ message: string }> => {
    const res = await fetch(`${crawlerBasePath}/reindex`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!res.ok) throw new Error(`Crawler reindex: ${res.status}`);
    return res.json();
  },

  stop: async (): Promise<{ message: string }> => {
    const res = await fetch(`${crawlerBasePath}/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!res.ok) throw new Error(`Crawler stop: ${res.status}`);
    return res.json();
  },

  getRuns: async (limit: number = 20): Promise<CrawlerRun[]> => {
    const res = await fetch(`${crawlerBasePath}/runs?limit=${limit}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Crawler runs: ${res.status}`);
    return res.json();
  },
};

// ── RNDG Catalog Poller API ───────────────────────────────────────────────────

export interface RndgPollState {
  id: number;
  lastPollAt: string;            // ISO-8601 datetime
  lastChangeDate: string | null; // ISO-8601 date
  entriesFetched: number;
}

export interface RndgTriggerResult {
  /** 'processing' when the server accepted the request but the poll is still running (HTTP 202) */
  status: 'processing' | 'done';
  entriesFetched?: number;
  pollState?: RndgPollState;
}

export const rndgApi = {
  getPollState: async (): Promise<RndgPollState | null> => {
    const response = await apiClient.get('/api/v1/rndg/poll-state');
    return response.status === 204 ? null : response.data;
  },

  triggerPoll: async (): Promise<RndgTriggerResult> => {
    const response = await apiClient.post('/api/v1/rndg/poll');
    if (response.status === 202) return { status: 'processing' };
    return { status: 'done', ...response.data };
  },
};

// ── MAPA Search Pool Admin API ────────────────────────────────────────────────
// No persisted poll state here (unlike RNDG) — the refresh writes straight to the
// Redis cache, so the frontend can only know the trigger was accepted, not when it finishes.

export const mapaAdminApi = {
  triggerRefresh: async (): Promise<void> => {
    await apiClient.post('/api/admin/mapa/refresh');
  },
};

// ── Generic CMS Admin API ────────────────────────────────────────────────────

export interface CmsSource {
  id?: string;
  name: string;
  type: 'DRUPAL_JSONAPI';
  baseUrl: string;
  authType: 'NONE' | 'BASIC' | 'BEARER';
  authUsername?: string;
  authPassword?: string;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FieldMappingEntry {
  source: string;
  type: 'text' | 'html' | 'integer' | 'decimal' | 'boolean' | 'datetime' | 'image' | 'url' | 'pipe-after';
}

export interface ExcludeFilterRule {
  field: string;
  operator: 'eq' | 'contains' | 'starts_with';
  value: string;
}

export interface CmsSlot {
  id?: string;
  slotId: string;
  label: string;
  source: { id: string } | CmsSource;
  contentType: string;
  fieldMapping: Record<string, FieldMappingEntry>;
  sortParam?: string;
  filterPublished: boolean;
  cacheTtlSeconds: number;
  rendererHint?: string;
  langcodeStrategy?: string;
  queryFilters?: Record<string, string>;
  excludeFilters?: ExcludeFilterRule[];
  defaultSize?: number | null;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SlotTemplateDto {
  id: string;
  label: string;
  contentType: string;
  rendererHint: string;
  langcodeStrategy: string;
  cacheTtlSeconds: number;
  filterPublished: boolean;
  fieldMapping: Record<string, FieldMappingEntry>;
  queryFilters?: Record<string, string>;
}

export interface CmsSlotDiagnostics {
  sourceUrl: string;
  httpStatus: number | null;
  error: string | null;
  rawItemCount: number;
  /** Total items of this content type in the source with no filters applied.
   *  null = probe not attempted; 0 = content type not found; >0 = exists but filtered out */
  totalInSource: number | null;
  hint: string | null;
}

export interface CmsSlotResponse {
  slotId: string;
  rendererHint: string;
  page: number;
  size: number;
  totalItems: number;
  items: Array<{ id: string; fields: Record<string, unknown>; children?: unknown[] }>;
  diagnostics?: CmsSlotDiagnostics;
}

export interface HelpPageDto {
  slug: string;
  contentJson: Record<string, unknown>;
  updatedAt: string;
}

export interface TranslationOverrideSummaryDto {
  namespace: string;
  keyCount: number;
  updatedAt: string;
  updatedBy: string;
}

export interface TranslationOverrideDto {
  namespace: string;
  content: Record<string, Record<string, unknown>>; // { pt: {...}, en: {...} }
  updatedAt: string;
  updatedBy: string;
}

export interface TranslationVersionDto {
  id: number;
  createdAt: string;
  createdBy: string;
  restoredFromId: number | null;
}

export interface CmsPage {
  id?: string;
  slug: string;
  pageTitle: string;
  slotId: string;
  itemId: string | null;
  sourceUrl: string | null;
  navLabel: string | null;
  navOrder: number;
  navEnabled: boolean;
  enabled: boolean;
}

export interface CmsSetting {
  key: string;
  locale: string;
  value: string | null;
}

export const cmsAdminApi = {
  // Sources
  getSources: async (): Promise<CmsSource[]> => {
    const response = await apiClient.get('/api/admin/cms/sources');
    return response.data;
  },
  createSource: async (source: CmsSource): Promise<CmsSource> => {
    const response = await apiClient.post('/api/admin/cms/sources', source);
    return response.data;
  },
  updateSource: async (id: string, source: CmsSource): Promise<CmsSource> => {
    const response = await apiClient.put(`/api/admin/cms/sources/${id}`, source);
    return response.data;
  },
  testSource: async (id: string): Promise<{ status: string; message: string }> => {
    const response = await apiClient.get(`/api/admin/cms/sources/${id}/test`);
    return response.data;
  },

  // Slot Templates
  getSlotTemplates: async (): Promise<SlotTemplateDto[]> => {
    const response = await apiClient.get('/api/admin/cms/slot-templates');
    return response.data;
  },

  // Slots
  getSlots: async (): Promise<CmsSlot[]> => {
    const response = await apiClient.get('/api/admin/cms/slots');
    return response.data;
  },
  createSlot: async (slot: CmsSlot): Promise<CmsSlot> => {
    const response = await apiClient.post('/api/admin/cms/slots', slot);
    return response.data;
  },
  updateSlot: async (id: string, slot: CmsSlot): Promise<CmsSlot> => {
    const response = await apiClient.put(`/api/admin/cms/slots/${id}`, slot);
    return response.data;
  },
  getSourceResourceTypes: async (id: string): Promise<string[]> => {
    const response = await apiClient.get(`/api/admin/cms/sources/${id}/resource-types`);
    return response.data;
  },

  previewSlot: async (id: string): Promise<CmsSlotResponse> => {
    const response = await apiClient.get(`/api/admin/cms/slots/${id}/preview`);
    return response.data;
  },
  previewSlotItem: async (id: string, itemId: string): Promise<CmsSlotResponse> => {
    const response = await apiClient.get(`/api/admin/cms/slots/${id}/preview?itemId=${encodeURIComponent(itemId)}`);
    return response.data;
  },
  deleteSlot: async (id: string): Promise<{ message: string; id: string }> => {
    const response = await apiClient.delete(`/api/admin/cms/slots/${id}`);
    return response.data;
  },
  invalidateSlotCache: async (id: string): Promise<{ message: string }> => {
    const response = await apiClient.delete(`/api/admin/cms/slots/${id}/cache`);
    return response.data;
  },

  // Pages
  getPages: async (): Promise<CmsPage[]> => {
    const response = await apiClient.get('/api/admin/cms/pages');
    return response.data;
  },
  createPage: async (page: CmsPage): Promise<CmsPage> => {
    const response = await apiClient.post('/api/admin/cms/pages', page);
    return response.data;
  },
  updatePage: async (id: string, page: CmsPage): Promise<CmsPage> => {
    const response = await apiClient.put(`/api/admin/cms/pages/${id}`, page);
    return response.data;
  },
  deletePage: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/admin/cms/pages/${id}`);
  },

  // Settings
  getSettings: async (): Promise<CmsSetting[]> => {
    const response = await apiClient.get('/api/admin/cms/settings');
    return response.data;
  },
  updateSettings: async (settings: CmsSetting[]): Promise<CmsSetting[]> => {
    const response = await apiClient.put('/api/admin/cms/settings', settings);
    return response.data;
  },

  // Help Pages
  getHelpPage: async (slug: string): Promise<HelpPageDto> => {
    const response = await apiClient.get(`/api/admin/cms/help-page/${slug}`);
    return response.data;
  },
  saveHelpPage: async (slug: string, contentJson: Record<string, unknown>): Promise<HelpPageDto> => {
    const response = await apiClient.put(`/api/admin/cms/help-page/${slug}`, contentJson);
    return response.data;
  },

  // Translation Overrides
  listTranslationOverrides: async (): Promise<TranslationOverrideSummaryDto[]> => {
    const response = await apiClient.get('/api/admin/cms/translations');
    return response.data;
  },
  getTranslationOverride: async (namespace: string): Promise<TranslationOverrideDto | null> => {
    try {
      const response = await apiClient.get(`/api/admin/cms/translations/${namespace}`);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        return null;
      }
      throw err;
    }
  },
  saveTranslationOverride: async (
    namespace: string,
    content: Record<string, Record<string, unknown>>,
  ): Promise<TranslationOverrideDto> => {
    const response = await apiClient.put(`/api/admin/cms/translations/${namespace}`, content);
    return response.data;
  },
  listTranslationVersions: async (namespace: string): Promise<TranslationVersionDto[]> => {
    const response = await apiClient.get(`/api/admin/cms/translations/${namespace}/versions`);
    return response.data;
  },
  restoreTranslationVersion: async (namespace: string, versionId: number): Promise<TranslationOverrideDto> => {
    const response = await apiClient.post(`/api/admin/cms/translations/${namespace}/versions/${versionId}/restore`);
    return response.data;
  },

  // Content Browser
  browseContent: async (
    sourceId: string,
    contentType: string,
    page: number = 0,
    limit: number = 20,
    sort?: string,
    filter?: string,
  ): Promise<{ items: Record<string, unknown>[]; total: number; page: number; limit: number; error?: string }> => {
    const params = new URLSearchParams({
      contentType,
      page: String(page),
      limit: String(limit),
    });
    if (sort) params.append('sort', sort);
    if (filter) params.append('filter', filter);
    const response = await apiClient.get(
      `/api/admin/cms/sources/${sourceId}/content?${params.toString()}`,
    );
    return response.data;
  },
};


// ── Info Systems ──────────────────────────────────────────────────────────────

export interface InfoSystemDto {
  id: string;
  slug: string;
  acronym: string;
  fullName: string;
  menuDescription: string | null;
  menuOrder: number;
  menuEnabled: boolean;
  pageEnabled: boolean;
}

export interface InfoSystemNavItemDto {
  id: string | null;
  title: string;
  description: string | null;
  href: string;
  isExternal: boolean;
  iconKey: string | null;
  section: string | null;
  displayOrder: number;
  enabled: boolean;
  /** Source of this nav item: "database" (managed in backoffice) or "cms" (from Drupal CMS slot) */
  source: 'database' | 'cms';
}

export interface InfoSystemDetailDto {
  id: string;
  slug: string;
  acronym: string;
  fullName: string;
  description: string | null;
  systemUrl: string | null;
  logoSrc: string | null;
  iconKey: string | null;
  menuDescription: string | null;
  menuOrder: number;
  menuEnabled: boolean;
  pageEnabled: boolean;
  slotId: string | null;
  navItems: InfoSystemNavItemDto[];
}

export const infoSystemsAdminApi = {
  // Systems
  getSystems: async (): Promise<InfoSystemDto[]> => {
    const response = await apiClient.get('/api/admin/info-systems');
    return response.data;
  },
  getSystem: async (id: string): Promise<InfoSystemDetailDto> => {
    const response = await apiClient.get(`/api/admin/info-systems/${id}`);
    return response.data;
  },
  createSystem: async (system: Partial<InfoSystemDetailDto>): Promise<InfoSystemDetailDto> => {
    const response = await apiClient.post('/api/admin/info-systems', system);
    return response.data;
  },
  updateSystem: async (id: string, system: Partial<InfoSystemDetailDto>): Promise<InfoSystemDetailDto> => {
    const response = await apiClient.put(`/api/admin/info-systems/${id}`, system);
    return response.data;
  },
  deleteSystem: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/admin/info-systems/${id}`);
  },
  reorderSystems: async (orderedIds: string[]): Promise<void> => {
    await apiClient.post('/api/admin/info-systems/reorder', orderedIds);
  },

  // Nav Items
  getNavItems: async (systemId: string): Promise<InfoSystemNavItemDto[]> => {
    const response = await apiClient.get(`/api/admin/info-systems/${systemId}/nav-items`);
    return response.data;
  },
  createNavItem: async (systemId: string, item: Partial<InfoSystemNavItemDto>): Promise<InfoSystemNavItemDto> => {
    const response = await apiClient.post(`/api/admin/info-systems/${systemId}/nav-items`, item);
    return response.data;
  },
  updateNavItem: async (systemId: string, navItemId: string, item: Partial<InfoSystemNavItemDto>): Promise<InfoSystemNavItemDto> => {
    const response = await apiClient.put(`/api/admin/info-systems/${systemId}/nav-items/${navItemId}`, item);
    return response.data;
  },
  deleteNavItem: async (systemId: string, navItemId: string): Promise<void> => {
    await apiClient.delete(`/api/admin/info-systems/${systemId}/nav-items/${navItemId}`);
  },
  reorderNavItems: async (systemId: string, orderedIds: string[]): Promise<void> => {
    await apiClient.post(`/api/admin/info-systems/${systemId}/nav-items/reorder`, orderedIds);
  },

  /**
   * Fetches the public system detail by slug, which includes CMS-merged nav items.
   * Used in the backoffice detail page to preview CMS-sourced nav items.
   */
  getPublicSystemBySlug: async (slug: string, lang: string = 'pt'): Promise<InfoSystemDetailDto> => {
    const response = await apiClient.get(`/api/info-systems/${slug}?lang=${lang}`);
    return response.data;
  },
};


export default apiClient;
