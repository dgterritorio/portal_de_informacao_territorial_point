/** Shared types and pure utility functions for the Observatório D3 dashboard */

export type D3ChartType = 'bar' | 'line' | 'area' | 'scatter';
export type BarLayout = 'grouped' | 'horizontal';
export type OotuCube = 'new_observatorio' | 'cos' | 'crus' | 'cos_derived' | 'crus_derived' | 'srup';

export const SUPPORTED_CUBES: OotuCube[] = [
  'new_observatorio', 'cos', 'crus', 'cos_derived', 'crus_derived', 'srup',
];

export const RELATIVE_TIME_OPTIONS = [
  { label: 'Último ano',      value: 'lastyear' },
  { label: 'Hoje',            value: 'today' },
  { label: 'Ontem',           value: 'yesterday' },
  { label: 'Últimos 90 dias', value: '90daysago-today' },
];

export const CHART_COLORS = [
  '#0073e6', '#F97316', '#10b981', '#8b5cf6',
  '#ef4444', '#f59e0b', '#06b6d4', '#ec4899',
];

/** Category type for indicators */
export type IndicatorCategory =
  | 'acidentes'
  | 'veiculos'
  | 'demografia'
  | 'ambiente'
  | 'solo'
  | 'agua'
  | 'biodiversidade'
  | 'infraestruturas'
  | 'economia'
  | 'energia'
  | 'turismo'
  | 'empresas'
  | 'comercio'
  | 'habitacao'
  | 'agricultura-floresta'
  | 'atividades-economicas'
  | 'equipamentos-servicos'
  | 'populacao-social'
  | 'planos-territoriais'
  | 'recursos-naturais'
  | 'redes'
  | 'regime-uso-solo'
  | 'servidoes-restricoes'
  | 'sistema-urbano-habitacao'
  | 'territorios-administrativos'
  | 'territorios-gestao'
  | 'uso-solo-paisagem';

/** A single indicator from the OOTU OLAP API. */
export interface Indicator {
  id: number;
  publicId: number;
  name: string;
  descr?: string;
  category?: IndicatorCategory;
  unit?: string;
  latestValue?: number;
  latestYear?: string;
  trend?: { percent: number; up: boolean };
  timeSeries?: { year: string; value: number }[];
  exploreUrl?: string;
}

/** A geographic location group (e.g. Concelhos, NUTS II). */
export interface OotuLocation {
  group: string;
  label: string;
}

/**
 * One aggregate cell — one geographic entity × one year.
 * The aggregate endpoint returns all years at once; year filtering happens client-side.
 */
export interface OotuCell {
  code: string;
  name: string;
  value: number;
  year: string;
}

/** Raw fact record from the /facts endpoint. */
export interface OotuFact {
  locationCode: string;
  locationName: string;
  year: string;
  value: number;
}

/** Full aggregate response (all years for a given indicator + location group). */
export interface OotuAggregateResponse {
  group: string;
  cells: OotuCell[];
}

/** Paginated facts response. */
export interface OotuFactsResponse {
  total: number;
  page: number;
  pageSize: number;
  records: OotuFact[];
}

/** One row in a bar chart: name + one numeric value per year key */
export interface ChartDataPoint {
  name: string;
  [year: string]: number | string;
}

/** One series for a line/area chart */
export interface LineSeries {
  name: string;
  points: { year: string; value: number }[];
}

/** One panel on the dashboard */
export interface MetricSlot {
  id: string;
  indicator: Indicator;
  cube: OotuCube;
}

export function makeMetricSlot(indicator: Indicator, cube: OotuCube = 'new_observatorio'): MetricSlot {
  const id =
    typeof crypto !== 'undefined'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`;
  return { id, indicator, cube };
}

/** Extract unique sorted years (ascending) from aggregate cells. */
export function extractStepsFromCells(cells: OotuCell[]): string[] {
  return [...new Set(cells.map((c) => c.year))].sort();
}

/**
 * Extract grouped bar-chart data from aggregate cells.
 * Returns one row per geographic entity with one value column per selected year.
 */
export function extractBarDataFromCells(cells: OotuCell[], years: string[]): ChartDataPoint[] {
  try {
    if (!cells.length) return [];
    const validYears = years.length > 0 ? years : [extractStepsFromCells(cells).at(-1) ?? ''];
    const firstYear = validYears[0];
    const entityNames = [...new Map(
      cells.filter((c) => c.year === firstYear).map((c) => [c.name, c.name])
    ).values()];
    return entityNames
      .filter(Boolean)
      .map((name) => {
        const point: ChartDataPoint = { name };
        validYears.forEach((yr) => {
          const cell = cells.find((c) => c.name === name && c.year === yr);
          point[yr] = cell?.value ?? 0;
        });
        return point;
      })
      .filter((d) => Object.values(d).some((v) => typeof v === 'number' && !isNaN(v as number)));
  } catch {
    return [];
  }
}

/**
 * Extract category from indicator name using keyword matching.
 * More maintainable and flexible than ID-based ranges.
 */
export function getCategoryFromName(name: string): IndicatorCategory | null {
  const lower = name.toLowerCase();
  
  // Accidents
  if (lower.match(/(acidentes|rodoviário|colisões|atropelamentos|vítimas)/)) {
    return 'acidentes';
  }
  
  // Vehicles & Transport
  if (lower.match(/(veículos|transportes?|automóveis|ligeiros|pesados|motociclos|parque.*auto)/)) {
    return 'veiculos';
  }

  // Demography
  if (lower.match(/(população|habitant|residente|envelhecimento|natalidade|migrat|demográfica|índice.*envelhecimento)/)) {
    return 'demografia';
  }

  // Environment & Climate
  if (lower.match(/(ambiente|clima|emissões?|resíduos|poluição|alterações.*climáticas)/)) {
    return 'ambiente';
  }

  // Soil
  if (lower.match(/(solo|ocupação.*solo|artificializa|impermeabiliza|solo.*urbano|solo.*rústico|cos|território)/)) {
    return 'solo';
  }

  // Water
  if (lower.match(/(água|hídricos?|rios|albufeiras|consumo.*água)/)) {
    return 'agua';
  }

  // Biodiversity
  if (lower.match(/(biodiversidade|conservação|habitat|espécies|fauna|flora|áreas.*protegidas)/)) {
    return 'biodiversidade';
  }

  // Infrastructure
  if (lower.match(/(infraestrutura|abastecimento.*água|drenagem|saneamento|rede.*ferroviária|aeroporto|porto|acessibilidade.*infraestrutural)/)) {
    return 'infraestruturas';
  }

  // Economy
  if (lower.match(/(economia|finanças|pib|padrão.*vida|poder.*compra|inflação)/)) {
    return 'economia';
  }

  // Energy
  if (lower.match(/(energia|eletricidade|renováveis|consumo.*energia|gás)/)) {
    return 'energia';
  }

  // Tourism
  if (lower.match(/(turismo|alojamento.*turístico|dormidas|hóspedes)/)) {
    return 'turismo';
  }

  // Companies & Employment
  if (lower.match(/(empresas|emprego|desemprego|mercado.*trabalho|setor.*primário|setor.*secundário|setor.*terciário)/)) {
    return 'empresas';
  }

  // Commerce
  if (lower.match(/(comércio|exportaç|importaç|balança.*comercial)/)) {
    return 'comercio';
  }

  // Housing
  if (lower.match(/(habitação|fogos|edifícios|reabilitação|arrendamento|construção|parque.*habitacional)/)) {
    return 'habitacao';
  }

  // Agriculture & Forest
  if (lower.match(/(agricul|floresta|florestas|agroflorestal|saf|exploraç|culturas|produção.*padrão|superfície.*utilizada|povoamentos)/)) {
    return 'agricultura-floresta';
  }
  
  // Economic Activities & Innovation (Legacy fallback)
  if (lower.match(/(empresas|exportaç|importaç|turismo|alojamento.*turístico|alojamento.*local|economia|valor.*acrescentado|i&d|investigação|inovação)/)) {
    return 'atividades-economicas';
  }
  
  // Equipment & Services
  if (lower.match(/(equipamentos|serviços|escolas|ensino|hospital|saúde|centros?.*dia|creche|lar|estruturas.*residenciais|respostas?.*sociais)/)) {
    return 'equipamentos-servicos';
  }
  
  // Population & Social Structures (Legacy fallback)
  if (lower.match(/(população|habitant|residente|envelhecimento|natalidade|migrat|demográfica|beneficiários|rendimento.*social|índice.*envelhecimento)/)) {
    return 'populacao-social';
  }
  
  // Territorial Plans & Programs
  if (lower.match(/(pdm|planos?.*pormenor|planos?.*urbanização|programas?.*especiais|peot|prg|prot|piot|alteraç.*pdm|revisão.*pdm)/)) {
    return 'planos-territoriais';
  }
  
  // Natural Resources & Environmental Sustainability (Legacy fallback)
  if (lower.match(/(recursos.*naturais|sustentabilidade|massas?.*água|habitat|biodiversidade|áreas.*protegidas|ren|reserva.*ecológica|vegetação|conservação|desertificação)/)) {
    return 'recursos-naturais';
  }
  
  // Networks
  if (lower.match(/(rede|urbact|eurocities|cidades.*circulares|participação.*redes|adaptação.*climática|redes.*internacionais)/)) {
    return 'redes';
  }
  
  // Land Use Regime (CRUS)
  if (lower.match(/(crus|regime.*uso.*solo|classes?.*uso|qualificação.*solo|espaços?.*agrícolas|espaços?.*florestais)/)) {
    return 'regime-uso-solo';
  }
  
  // Public Utility Easements & Restrictions (SRUP)
  if (lower.match(/(srup|servidões|restrições.*utilidade|faixas.*salvaguarda)/)) {
    return 'servidoes-restricoes';
  }
  
  // Urban System & Housing (Legacy fallback)
  if (lower.match(/(habitação|fogos|edifícios|reabilitação|arrendamento|construção|obras|sistema.*urbano|parque.*habitacional)/)) {
    return 'sistema-urbano-habitacao';
  }
  
  // Administrative Territories
  if (lower.match(/(municípios|freguesias|concelhos|nuts|ccdr|limites.*administrativos|delimitaç.*administrativa|áreas.*municípios)/)) {
    return 'territorios-administrativos';
  }
  
  // Management Territories
  if (lower.match(/(gestão.*territorial|zif|áreas.*inte?gradas|ordenamento|transformação.*paisagem|unidades.*homogéneas|áreas.*reabilitação)/)) {
    return 'territorios-gestao';
  }
  
  // Land Use & Landscape - check last as it's broadest
  if (lower.match(/(uso.*solo|ocupação.*solo|artificializa|impermeabiliza|solo.*urbano|solo.*rústico|cos|paisagem|território|ran|reserva.*agrícola)/)) {
    return 'uso-solo-paisagem';
  }
  
  return null;
}

/**
 * Legacy function kept for backward compatibility
 * @deprecated Use getCategoryFromName instead
 */
export function getCategoryFromId(id: number): IndicatorCategory | null {
  // Fallback logic: most indicators are in uso-solo-paisagem
  if (id >= 500) return 'uso-solo-paisagem';
  return null;
}

/**
 * Extract unit from indicator name (parses content inside last parentheses).
 * Example: "Área florestal (ha)" → "ha"
 */
export function extractUnit(name: string): string | null {
  const match = name.match(/\(([^)]+)\)$/);
  return match ? match[1] : null;
}

/**
 * Format numeric value for display based on magnitude.
 */
export function formatValue(v: number | undefined | null): string {
  if (v == null) return '—';
  if (v >= 10000) return Math.round(v).toLocaleString('pt-PT');
  if (v >= 100) return Math.round(v).toLocaleString('pt-PT');
  if (v >= 10) return v.toFixed(1);
  return v.toFixed(2);
}

/**
 * Get Tailwind CSS classes for category badge.
 * Colors are grouped thematically for easier visual parsing.
 */
export function getCategoryClass(category: string | undefined | null): string {
  if (!category) return 'bg-gray-100 text-gray-600';
  
  const classes: Record<IndicatorCategory, string> = {
    // New categories
    'acidentes': 'bg-red-50 text-red-700',
    'veiculos': 'bg-slate-50 text-slate-700',
    'demografia': 'bg-indigo-50 text-indigo-700',
    'ambiente': 'bg-emerald-50 text-emerald-700',
    'solo': 'bg-amber-50 text-amber-700',
    'agua': 'bg-blue-50 text-blue-700',
    'biodiversidade': 'bg-green-50 text-green-700',
    'economia': 'bg-blue-50 text-blue-700',
    'energia': 'bg-yellow-50 text-yellow-700',
    'turismo': 'bg-orange-50 text-orange-700',
    'empresas': 'bg-blue-50 text-blue-700',
    'comercio': 'bg-blue-50 text-blue-700',
    'habitacao': 'bg-orange-50 text-orange-700',

    // Natural resources (greens)
    'agricultura-floresta': 'bg-green-50 text-green-700',
    'recursos-naturais': 'bg-emerald-50 text-emerald-700',
    
    // Territory & land (earth tones)
    'uso-solo-paisagem': 'bg-amber-50 text-amber-700',
    'regime-uso-solo': 'bg-yellow-50 text-yellow-700',
    
    // Urban & built environment (oranges/reds)
    'sistema-urbano-habitacao': 'bg-orange-50 text-orange-700',
    'infraestruturas': 'bg-red-50 text-red-700',
    'servidoes-restricoes': 'bg-rose-50 text-rose-700',
    
    // Economic & social (blues/purples)
    'atividades-economicas': 'bg-blue-50 text-blue-700',
    'populacao-social': 'bg-indigo-50 text-indigo-700',
    'equipamentos-servicos': 'bg-purple-50 text-purple-700',
    
    // Governance & planning (cool neutrals)
    'planos-territoriais': 'bg-slate-50 text-slate-700',
    'territorios-administrativos': 'bg-gray-50 text-gray-700',
    'territorios-gestao': 'bg-zinc-50 text-zinc-700',
    
    // Networks (cyan)
    'redes': 'bg-cyan-50 text-cyan-700',
  };
  
  return classes[category as IndicatorCategory] || 'bg-gray-100 text-gray-600';
}

// ── Raw API DTOs (mirroring OOTU backend DTOs) ───────────────────────────────

/**
 * Bare indicator from the raw `/indicators` list endpoint.
 * Enriched into `Indicator` by the consuming code.
 */
export interface OotuIndicator {
  id: number;
  publicId: number;
  name: string;
}

/**
 * Paginated indicators list from `GET /api/observatorio/indicators`.
 */
export interface OotuIndicatorsResponse {
  total: number;
  page: number;
  pageSize: number;
  indicators: OotuIndicator[];
}

/**
 * Rich indicator metadata from `GET /api/observatorio/indicators/{id}/info`.
 */
export interface OotuIndicatorInfo {
  id: number;
  name: string;
  symbol: string;
  type: string;
  precision: number;
  defaultGeo: string;
  defaultYear: string;
  exploreUrl: string;
  description: string | null;
}

/**
 * AI-generated analysis from `GET /api/observatorio/indicators/{id}/ai`.
 */
export interface OotuIndicatorAi {
  indicatorId: number;
  year: number;
  analysis: string;
}

/**
 * Location groups list from `GET /api/observatorio/indicators/{id}/locations`.
 */
export interface OotuLocationsResponse {
  locations: OotuLocation[];
}

/**
 * Years list from `GET /api/observatorio/indicators/{id}/years`.
 */
export interface OotuYearsResponse {
  years: string[];
}

/**
 * History response from `GET /api/observatorio/indicators/{id}/history`.
 * Returns all cells aggregated across all locations, one per year.
 */
export interface OotuHistoryResponse {
  cells: OotuCell[];
}

/**
 * Extract line/area series from aggregate cells.
 * Returns one series per geographic entity across all years, sorted by latest value desc.
 */
export function extractLineDataFromCells(cells: OotuCell[], topN: number | null): LineSeries[] {
  try {
    if (!cells.length) return [];
    const entityMap = new Map<string, { year: string; value: number }[]>();
    cells.forEach((cell) => {
      if (!cell.name) return;
      if (!entityMap.has(cell.name)) entityMap.set(cell.name, []);
      entityMap.get(cell.name)!.push({ year: cell.year, value: cell.value });
    });
    let series = Array.from(entityMap.entries()).map(([name, points]) => ({
      name,
      points: points.sort((a, b) => a.year.localeCompare(b.year)),
    }));
    series.sort((a, b) => (b.points.at(-1)?.value ?? 0) - (a.points.at(-1)?.value ?? 0));
    if (topN != null) series = series.slice(0, topN);
    return series;
  } catch {
    return [];
  }
}

