/**
 * Catalog API Service
 * Handles communication with the catalog entry backend API
 */

import { loadRuntimeConfig } from './runtimeConfig';
import { getToken } from '@/lib/keycloak';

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

/**
 * Persona types for catalog filtering
 * These match the backend Persona enum
 */
export type Persona = 'PUBLIC' | 'RESEARCHER' | 'GOVERNMENT' | 'BUSINESS' | 'EDUCATION' | 'ALL';

/**
 * Category types for thematic area classification
 * These match the backend Category enum
 */
export type Category =
  | 'CADASTRO'
  | 'CARTOGRAFIA'
  | 'ORDENAMENTO_TERRITORIO'
  | 'SNIG'
  | 'SMOS'
  | 'FOTOGRAFIA_AEREA'
  | 'GEODESIA'
  | 'SNIT'
  | 'CARTOGRAFIA_ANTIGA'
  | 'DGT'
  | 'APA'
  | 'MERA_COMUNICACAO_PREVIA'
  | 'FORA_AMBITO_DGT'
  | 'OUTROS';

/**
 * Available personas for user selection (excludes 'ALL' which is for universal entries)
 */
export const SELECTABLE_PERSONAS: Exclude<Persona, 'ALL'>[] = [
  'PUBLIC',
  'GOVERNMENT',
  'RESEARCHER',
  'BUSINESS',
  'EDUCATION',
];

export interface RichCatalogEntry {
  // Identity
  id: number;
  catalogId?: string;                  // Human-readable ID: "CAT-001"
  titulo: string;                      // was: searchTerm
  sigla?: string;                      // "SNIG", "MapasPT"
  designacaoCompleta?: string;         // Full official name

  // Display text
  descricaoCurta: string;              // was: description
  useEstRecursoPara?: string;          // Guidance blurb shown on card

  // Search & discovery
  questoesAssociadas?: string[];       // was: question (single → array)
  palavrasChave?: string[];            // was: tags

  // Classification (display + UI-level filtering)
  temaPrincipal?: string;              // "Cartografia", "Ordenamento…"
  temasSecundarios?: string[];
  tipoRecurso?: string;                // "Plataforma", "API / serviço", "Visualizador"
  sistemaFonte?: string[];             // ["SNIG"], ["SNIT"] — backend TEXT[] array
  entidadeResponsavel?: string;        // "DGT"

  // Audience
  publicoAlvo?: string[];              // "Todos", "Investigador", "Técnico municipal"
  necessidadesAcoes?: string[];        // "Descarregar dados", "Ver no mapa"

  // Coverage
  ambitoTerritorial?: string;          // "Nacional", "Portugal Continental"
  disponibilidadeAcesso?: string[];    // "Download", "API/webservice", "Visualização"

  // Links (was: single link: string)
  linkPrincipal?: string;
  linkMapa?: string;
  linkDownload?: string;
  linkMetadados?: string;
  linkApiWebservice?: string;          // Supports "Name|URL; Name2|URL2" multi-service format
  linkDocumentacao?: string;

  // Presentation
  badgeTexto?: string;                 // Card badge: "Plataforma", "API / serviço"
  imagemUrl?: string;                  // Optional; falls back to auto-generated SVG
  textoAlternativoImagem?: string;     // Accessibility alt text

  // Access control (kept — drives server-side persona filtering)
  persona: Persona;

  // Management
  isActive?: boolean;                  // derived: estadoEntrada === 'Ativo' | 'Active'
  estadoEntrada: 'Ativo' | 'Inativo' | 'Rascunho' | 'Active' | 'Inactive' | 'Draft';
  displayOrder: number;
  prioridadeResultados?: 'Alta' | 'Média' | 'Baixa' | 'High' | 'Medium' | 'Low';
  language: string;
  featuredOnHome: boolean;

  // Audit
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;

  // Backoffice-only fields (not exposed in public endpoints)
  notasInternas?: string;
  fonteJustificacao?: string;

  // Legacy fields (kept for backward compatibility during migration)
  label?: string;
  category?: Category;
  searchTerm?: string;      // alias for titulo
  description?: string;     // alias for descricaoCurta
  link?: string;            // alias for linkPrincipal
  tags?: string[];          // alias for palavrasChave
  question?: string;        // single-value legacy for questoesAssociadas
}

/** @deprecated Use RichCatalogEntry */
export type CatalogEntry = RichCatalogEntry;

/** Required fields when creating a new catalog entry */
export type CreateCatalogEntryPayload =
  Required<Pick<RichCatalogEntry, 'titulo' | 'descricaoCurta' | 'persona' | 'estadoEntrada' | 'displayOrder' | 'language' | 'featuredOnHome'>> &
  Partial<Omit<RichCatalogEntry, 'id' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy'>>;

/** Fields that can be updated on an existing catalog entry */
export type UpdateCatalogEntryPayload = Partial<
  Omit<RichCatalogEntry, 'id' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy'>
>;

// Maps v2 TipoConteudo enum values to human-readable Portuguese display strings
// used by tabMatch() and CatalogResultCard.
export const TIPO_CONTEUDO_DISPLAY: Record<string, string> = {
  PLATAFORMA: 'Plataforma',
  VISUALIZADOR: 'Visualizador',
  SERVICO_API: 'API / serviço',
  FERRAMENTA_ANALISE: 'Ferramenta de análise',
  CONJUNTO_DADOS: 'Conjunto de dados',
  METADADOS: 'Metadados',
  DOCUMENTO: 'Documento',
  LEGISLACAO: 'Legislação',
  MAPA_TEMATICO: 'Mapa temático',
  MAPA_VISUALIZADOR: 'Visualizador de mapa',
};

// Maps v2 TipoConteudo enum values to human-readable English display strings.
export const TIPO_CONTEUDO_DISPLAY_EN: Record<string, string> = {
  PLATAFORMA: 'Platform',
  VISUALIZADOR: 'Viewer',
  SERVICO_API: 'API / service',
  FERRAMENTA_ANALISE: 'Analysis tool',
  CONJUNTO_DADOS: 'Dataset',
  METADADOS: 'Metadata',
  DOCUMENTO: 'Document',
  LEGISLACAO: 'Legislation',
  MAPA_TEMATICO: 'Thematic map',
  MAPA_VISUALIZADOR: 'Map viewer',
};

/**
 * Returns the locale-appropriate TipoConteudo display map.
 */
export function getTipoConteudoDisplay(locale: string): Record<string, string> {
  return locale === 'en' ? TIPO_CONTEUDO_DISPLAY_EN : TIPO_CONTEUDO_DISPLAY;
}

// Maps v2 EstadoRecurso enum values to v1 estadoEntrada display strings.
const ESTADO_DISPLAY: Record<string, string> = {
  ATIVO: 'Ativo',
  RASCUNHO: 'Rascunho',
  INATIVO: 'Inativo',
};

const ESTADO_DISPLAY_EN: Record<string, string> = {
  ATIVO: 'Active',
  RASCUNHO: 'Draft',
  INATIVO: 'Inactive',
};

// Maps v2 Prioridade enum values to v1 prioridadeResultados display strings.
const PRIORIDADE_DISPLAY: Record<string, string> = {
  ALTA: 'Alta',
  MEDIA: 'Média',
  BAIXA: 'Baixa',
};

const PRIORIDADE_DISPLAY_EN: Record<string, string> = {
  ALTA: 'High',
  MEDIA: 'Medium',
  BAIXA: 'Low',
};

/**
 * Map a raw v2 CatalogResourceDto (from /api/catalog/search) to the RichCatalogEntry
 * shape consumed by the frontend components and catalogSearch utilities.
 * @param resource - Raw DTO from the backend
 * @param index - Array index used as numeric id
 * @param locale - Language code ('pt' or 'en') for locale-aware display mapping
 */
function mapCatalogResource(resource: Record<string, any>, index: number, locale: string = 'pt'): RichCatalogEntry {
  const temas: string[] = resource.temas ?? [];
  const tipoDisplayMap = locale === 'en' ? TIPO_CONTEUDO_DISPLAY_EN : TIPO_CONTEUDO_DISPLAY;
  const estadoDisplayMap = locale === 'en' ? ESTADO_DISPLAY_EN : ESTADO_DISPLAY;
  const prioridadeDisplayMap = locale === 'en' ? PRIORIDADE_DISPLAY_EN : PRIORIDADE_DISPLAY;
  return {
    // v2 uses string IDs ("CAT-001"); use the array index as a stable numeric id
    // and store the real string id in catalogId for display/deep-linking purposes.
    id: index,
    catalogId: resource.id,
    titulo: resource.titulo ?? '',
    sigla: resource.sigla,
    descricaoCurta: resource.descricaoCurta ?? '',
    useEstRecursoPara: resource.useEsteRecursoPara,
    temaPrincipal: temas[0],
    temasSecundarios: temas.slice(1),
    tipoRecurso: resource.tipoConteudo
      ? (tipoDisplayMap[resource.tipoConteudo] ?? resource.tipoConteudo)
      : undefined,
    sistemaFonte: resource.sistemaFonte,
    ambitoTerritorial: resource.ambitoTerritorial,
    publicoAlvo: resource.publicoAlvo,
    necessidadesAcoes: resource.necessidadesUtilizador,
    questoesAssociadas: resource.perguntasAssociadas,
    palavrasChave: resource.palavrasChave,
    linkPrincipal: resource.linkPrincipal,
    linkMapa: resource.linkMapa,
    linkDownload: resource.linkDownload,
    linkMetadados: resource.linkMetadados,
    linkApiWebservice: resource.linkApiServico,
    linkDocumentacao: resource.linkDocumentacao,
    disponibilidadeAcesso: resource.disponibilidadeAcesso,
    badgeTexto: resource.badgeTexto,
    imagemUrl: resource.imagemUrl,
    textoAlternativoImagem: resource.imagemAltText,
    prioridadeResultados: resource.prioridade
      ? (prioridadeDisplayMap[resource.prioridade] as RichCatalogEntry['prioridadeResultados'])
      : undefined,
    estadoEntrada: (estadoDisplayMap[resource.estado] ?? (locale === 'en' ? 'Active' : 'Ativo')) as RichCatalogEntry['estadoEntrada'],
    isActive: resource.estado === 'ATIVO',
    persona: 'ALL',
    displayOrder: 0,
    language: resource.idioma === 'EN' ? 'en' : 'pt',
    featuredOnHome: false,
    createdAt: resource.createdAt,
    updatedAt: resource.updatedAt,
    createdBy: resource.createdBy,
    updatedBy: resource.updatedBy,
  };
}

/**
 * Search catalog entries
 * @param query - Search term
 * @param _personas - Optional persona filters (multiple) — ignored in v2, kept for API compat
 * @param _categories - Optional category filters (multiple) — ignored in v2, kept for API compat
 * @param _labels - Optional label filters (multiple) — ignored in v2, kept for API compat
 * @param temas - Optional theme filters
 * @param tiposConteudo - Optional content type filters
 * @param sistemasFonte - Optional source system filters
 * @param publicosAlvo - Optional target audience filters
 * @param ambitosTerritoriais - Optional territorial scope filters
 * @param locale - Language code ('pt' or 'en') — passed as idioma to the API
 * @returns Array of matching catalog entries
 */
export const searchCatalog = async (
  query: string,
  locale: string = 'pt',
  _personas?: Persona[],
  _categories?: Category[],
  _labels?: string[],
  temas?: string[],
  tiposConteudo?: string[],
  sistemasFonte?: string[],
  publicosAlvo?: string[],
  ambitosTerritoriais?: string[],
): Promise<CatalogEntry[]> => {
  try {
    const apiUrl = await getApiUrl();
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    params.set('size', '50');
    params.set('idioma', locale === 'en' ? 'EN' : 'PT');
    if (temas?.length) temas.forEach(t => params.append('tema', t));
    if (tiposConteudo?.length) tiposConteudo.forEach(t => params.append('tipoConteudo', t));
    if (sistemasFonte?.length) sistemasFonte.forEach(s => params.append('sistemaFonte', s));
    if (publicosAlvo?.length) publicosAlvo.forEach(p => params.append('publico', p));
    if (ambitosTerritoriais?.length) ambitosTerritoriais.forEach(a => params.append('ambitoTerritorial', a));

    const response = await fetch(`${apiUrl}/api/catalog/search?${params}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.error('Catalog search failed:', response.status, response.statusText);
      return [];
    }

    const data = await response.json();
    // v2 API returns a Spring Page object: { content: [...], totalElements: N, ... }
    const items: unknown[] = Array.isArray(data) ? data : (data?.content ?? []);
    return (items as any[]).map((r, i) => mapCatalogResource(r, i, locale));
  } catch (error) {
    console.error('Error searching catalog:', error);
    return [];
  }
};

/**
 * Catalog vocabulary DTO returned by filter metadata endpoints.
 * Matches the CatalogVocabularyDto record on the backend.
 */
export interface CatalogVocabularyDto {
  vocabularyType: string;
  value: string;
  labelPt: string;
  labelEn: string;
}

/**
 * Get all available labels
 * @returns Array of unique labels
 */

/**
 * Get filter option lists from the public catalog endpoints.
 * These return the V15 predefined vocabulary values with i18n labels.
 */
export const getFilterTemas = async (): Promise<CatalogVocabularyDto[]> => {
  try {
    const apiUrl = await getApiUrl();
    const response = await fetch(`${apiUrl}/api/catalog/filters/temas`);
    if (!response.ok) return [];
    return response.json();
  } catch { return []; }
};

export const getFilterTiposConteudo = async (): Promise<CatalogVocabularyDto[]> => {
  try {
    const apiUrl = await getApiUrl();
    const response = await fetch(`${apiUrl}/api/catalog/filters/tipos-conteudo`);
    if (!response.ok) return [];
    return response.json();
  } catch { return []; }
};

export const getFilterSistemasFonte = async (): Promise<CatalogVocabularyDto[]> => {
  try {
    const apiUrl = await getApiUrl();
    const response = await fetch(`${apiUrl}/api/catalog/filters/sistemas-fonte`);
    if (!response.ok) return [];
    return response.json();
  } catch { return []; }
};

export const getFilterPublicosAlvo = async (): Promise<CatalogVocabularyDto[]> => {
  try {
    const apiUrl = await getApiUrl();
    const response = await fetch(`${apiUrl}/api/catalog/filters/publicos-alvo`);
    if (!response.ok) return [];
    return response.json();
  } catch { return []; }
};

export const getFilterAmbitosTerritoriais = async (): Promise<CatalogVocabularyDto[]> => {
  try {
    const apiUrl = await getApiUrl();
    const response = await fetch(`${apiUrl}/api/catalog/filters/ambitos-territoriais`);
    if (!response.ok) return [];
    return response.json();
  } catch { return []; }
};

export const getCatalogLabels = async (): Promise<string[]> => {
  try {
    const apiUrl = await getApiUrl();
    const response = await fetch(`${apiUrl}/api/catalog/labels`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.error('Failed to fetch catalog labels:', response.status);
      return [];
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error fetching catalog labels:', error);
    return [];
  }
};

/**
 * Get all active catalog entries for a specific language.
 * Used to populate the suggest panel and category cards on the frontend.
 * Fetches from the v2 search endpoint (no query = all active entries).
 * @param locale - Language code ('pt' or 'en') — passed as idioma to the API
 * @returns Array of all active catalog entries
 */
export const getCatalogEntries = async (locale: string = 'pt'): Promise<CatalogEntry[]> => {
  try {
    const apiUrl = await getApiUrl();
    const idioma = locale === 'en' ? 'EN' : 'PT';
    // Fetch a large page of all active entries for local suggest scoring.
    // The /entries endpoint was removed in v2; the search endpoint with no query
    // returns all ATIVO entries ordered by priority.
    const response = await fetch(`${apiUrl}/api/catalog/search?size=200&idioma=${idioma}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.error('Failed to fetch catalog entries:', response.status);
      return [];
    }

    const data = await response.json();
    const items: unknown[] = Array.isArray(data) ? data : (data?.content ?? []);
    return (items as any[]).map((r, i) => mapCatalogResource(r, i, locale));
  } catch (error) {
    console.error('Error fetching catalog entries:', error);
    return [];
  }
};

/**
 * Map user roles to catalog persona
 * @param roles - Array of user roles from Keycloak
 * @returns Catalog persona string
 */
export const mapRolesToPersona = (roles: string[]): string => {
  // Check roles in priority order
  if (roles.includes('GOVERNMENT') || roles.includes('government') || roles.includes('ADMIN')) {
    return 'GOVERNMENT';
  }
  if (roles.includes('RESEARCHER') || roles.includes('researcher')) {
    return 'RESEARCHER';
  }
  if (roles.includes('BUSINESS') || roles.includes('business')) {
    return 'BUSINESS';
  }
  if (roles.includes('EDUCATION') || roles.includes('education')) {
    return 'EDUCATION';
  }
  // Default to PUBLIC for unauthenticated or general users
  return 'PUBLIC';
};

/**
 * Get persona from user context
 * @param user - User object from AuthContext
 * @returns Persona string or undefined for unauthenticated users
 */
export const getPersonaFromUser = (user: { roles: string[] } | null): string | undefined => {
  if (!user || !user.roles || user.roles.length === 0) {
    return undefined; // Let backend default to PUBLIC
  }
  return mapRolesToPersona(user.roles);
};

// ---------------------------------------------------------------------------
// Admin API types
// ---------------------------------------------------------------------------

export interface AdminCatalogListParams {
  estado?: RichCatalogEntry['estadoEntrada'];
  tipoRecurso?: string;
  q?: string;
}

export interface CatalogEntryStatusUpdate {
  estadoEntrada: RichCatalogEntry['estadoEntrada'];
}

// ---------------------------------------------------------------------------
// Admin API functions
// ---------------------------------------------------------------------------

/**
 * Admin: List all catalog entries (active + draft + inactive)
 * Requires ADMIN role (enforced server-side)
 */
export const adminGetCatalogEntries = async (params?: AdminCatalogListParams): Promise<RichCatalogEntry[]> => {
  const apiUrl = await getApiUrl();
  const searchParams = new URLSearchParams();
  if (params?.estado) searchParams.set('estado', params.estado);
  if (params?.tipoRecurso) searchParams.set('tipoRecurso', params.tipoRecurso);
  if (params?.q) searchParams.set('q', params.q);
  const query = searchParams.toString();
  const url = query
    ? `${apiUrl}/api/admin/catalog/entries?${query}`
    : `${apiUrl}/api/admin/catalog/entries`;
  const token = getToken();
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
  });
  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText);
    throw new Error(`Failed to fetch catalog entries (${response.status}): ${errorText}`);
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
};

/**
 * Admin: Get single entry by ID (includes notasInternas, fonteJustificacao)
 */
export const adminGetCatalogEntry = async (id: number): Promise<RichCatalogEntry | null> => {
  try {
    const apiUrl = await getApiUrl();
    const token = getToken();
    const response = await fetch(`${apiUrl}/api/admin/catalog/entries/${id}`, {
      method: 'GET',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
    });
    if (!response.ok) {
      console.error('Admin catalog get failed:', response.status, response.statusText);
      return null;
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching admin catalog entry:', error);
    return null;
  }
};

/**
 * Admin: Create new catalog entry
 */
export const adminCreateCatalogEntry = async (entry: CreateCatalogEntryPayload): Promise<RichCatalogEntry> => {
  const apiUrl = await getApiUrl();
  const token = getToken();
  const response = await fetch(`${apiUrl}/api/admin/catalog/entries`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(entry),
  });
  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText);
    throw new Error(`Admin catalog create failed (${response.status}): ${errorText}`);
  }
  return await response.json();
};

/**
 * Admin: Full update of catalog entry
 */
export const adminUpdateCatalogEntry = async (id: number, entry: UpdateCatalogEntryPayload): Promise<RichCatalogEntry> => {
  const apiUrl = await getApiUrl();
  const token = getToken();
  const response = await fetch(`${apiUrl}/api/admin/catalog/entries/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(entry),
  });
  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText);
    throw new Error(`Admin catalog update failed (${response.status}): ${errorText}`);
  }
  return await response.json();
};

/**
 * Admin: Fast status toggle
 */
export const adminUpdateCatalogEntryStatus = async (id: number, update: CatalogEntryStatusUpdate): Promise<RichCatalogEntry> => {
  const apiUrl = await getApiUrl();
  const token = getToken();
  const response = await fetch(`${apiUrl}/api/admin/catalog/entries/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(update),
  });
  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText);
    throw new Error(`Admin catalog status update failed (${response.status}): ${errorText}`);
  }
  return await response.json();
};

/**
 * Admin: Soft delete (sets estadoEntrada = 'Inativo')
 */
export const adminDeleteCatalogEntry = async (id: number): Promise<void> => {
  const apiUrl = await getApiUrl();
  const token = getToken();
  const response = await fetch(`${apiUrl}/api/admin/catalog/entries/${id}`, {
    method: 'DELETE',
    headers: {
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
  });
  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText);
    throw new Error(`Admin catalog delete failed (${response.status}): ${errorText}`);
  }
};

