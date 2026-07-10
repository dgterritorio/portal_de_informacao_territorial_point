import { RichCatalogEntry, CatalogVocabularyDto, TIPO_CONTEUDO_DISPLAY, TIPO_CONTEUDO_DISPLAY_EN, getTipoConteudoDisplay } from '@/lib/catalogApi';
import { DirectionCategory, DirectionOption } from '@/data/directionData';

/**
 * Calculate relevance score for a catalog entry based on a search query
 * Higher scores = more relevant for sorting suggest results
 *
 * Scoring rules:
 * - Exact match on titulo: 100
 * - titulo starts with query: 80
 * - titulo contains query (case-insensitive): 60
 * - questoesAssociadas contains query: 40
 * - palavrasChave contains query: 30
 * - descricaoCurta contains query: 20
 * - sigla matches query: 70
 * - tipoRecurso contains query: 10
 * - No match: 0
 *
 * Bonuses:
 * - prioridadeResultados === 'Alta': +15
 * - featuredOnHome === true: +5
 *
 * @param entry - The catalog entry to score
 * @param query - The search query
 * @returns Relevance score (number >= 0)
 */
export function scoreItem(entry: RichCatalogEntry, query: string): number {
  if (!query || !query.trim()) {
    return 0;
  }

  const q = query.trim().toLowerCase();
  let score = 0;

  // Titulo scoring (pick highest applicable tier)
  const titulo = (entry.titulo || '').toLowerCase();
  if (titulo === q) {
    score = Math.max(score, 100);
  } else if (titulo.startsWith(q)) {
    score = Math.max(score, 80);
  } else if (titulo.includes(q)) {
    score = Math.max(score, 60);
  }

  // Sigla match
  if (entry.sigla && entry.sigla.toLowerCase().includes(q)) {
    score = Math.max(score, 70);
  }

  // questoesAssociadas
  if (entry.questoesAssociadas?.some(q2 => q2.toLowerCase().includes(q))) {
    score = Math.max(score, 40);
  }

  // palavrasChave
  if (entry.palavrasChave?.some(k => k.toLowerCase().includes(q))) {
    score = Math.max(score, 30);
  }

  // descricaoCurta
  if ((entry.descricaoCurta || '').toLowerCase().includes(q)) {
    score = Math.max(score, 20);
  }

  // tipoRecurso
  if ((entry.tipoRecurso || '').toLowerCase().includes(q)) {
    score = Math.max(score, 10);
  }

  // Bonuses (stacking)
  if (entry.prioridadeResultados === 'Alta' || entry.prioridadeResultados === 'High') {
    score += 15;
  }

  if (entry.featuredOnHome) {
    score += 5;
  }

  return score;
}

/**
 * Determine if a catalog entry belongs to a given tab
 *
 * Tab matching logic:
 * - 'todos': always true
 * - 'plataformas': tipoRecurso matches 'Plataforma', 'Visualizador', or 'Geoportal'
 * - 'apis': tipoRecurso matches 'API / serviço', 'API', 'Serviço web', or 'Serviço'
 * - 'indicadores': tipoRecurso matches 'Indicadores', 'Indicador', 'Estatísticas' OR temaPrincipal matches 'Indicadores'
 * - 'documentos': tipoRecurso matches 'Documento', 'Relatório', 'Publicação', or 'Ficha'
 * - 'ajuda': tipoRecurso matches 'Ajuda', 'FAQ', 'Tutorial', 'Guia' OR temaPrincipal matches 'Ajuda'
 * - 'web': always false (web tab is for CrawlerResults, not catalog entries)
 * - unknown tab: false
 *
 * Matching is case-insensitive and uses .includes() for partial matches
 *
 * @param entry - The catalog entry to check
 * @param tab - The tab name
 * @returns true if the entry belongs to the tab, false otherwise
 */
export function tabMatch(entry: RichCatalogEntry, tab: string): boolean {
  if (tab === 'todos') {
    return true;
  }

  if (tab === 'web') {
    return false;
  }

  const tipoRecursoLower = entry.tipoRecurso?.toLowerCase() ?? '';
  const temaPrincipalLower = entry.temaPrincipal?.toLowerCase() ?? '';

  switch (tab) {
    case 'plataformas':
      return (
        tipoRecursoLower.includes('plataforma') ||
        tipoRecursoLower.includes('platform') ||
        tipoRecursoLower.includes('visualizador') ||
        tipoRecursoLower.includes('viewer') ||
        tipoRecursoLower.includes('geoportal')
      );

    case 'apis':
      return (
        tipoRecursoLower.includes('api') ||
        tipoRecursoLower.includes('serviço') ||
        tipoRecursoLower.includes('servico') ||
        tipoRecursoLower.includes('service')
      );

    case 'indicadores':
      return (
        tipoRecursoLower.includes('indicador') ||
        tipoRecursoLower.includes('indicator') ||
        tipoRecursoLower.includes('estatísticas') ||
        tipoRecursoLower.includes('estatisticas') ||
        tipoRecursoLower.includes('statistics') ||
        temaPrincipalLower.includes('indicador') ||
        temaPrincipalLower.includes('indicator')
      );

    case 'documentos':
      return (
        tipoRecursoLower.includes('documento') ||
        tipoRecursoLower.includes('document') ||
        tipoRecursoLower.includes('relatório') ||
        tipoRecursoLower.includes('relatorio') ||
        tipoRecursoLower.includes('report') ||
        tipoRecursoLower.includes('publicação') ||
        tipoRecursoLower.includes('publicacao') ||
        tipoRecursoLower.includes('publication') ||
        tipoRecursoLower.includes('ficha')
      );

    case 'ajuda':
      return (
        tipoRecursoLower.includes('ajuda') ||
        tipoRecursoLower.includes('help') ||
        tipoRecursoLower.includes('faq') ||
        tipoRecursoLower.includes('tutorial') ||
        tipoRecursoLower.includes('guia') ||
        tipoRecursoLower.includes('guide') ||
        temaPrincipalLower.includes('ajuda') ||
        temaPrincipalLower.includes('help')
      );

    default:
      return false;
  }
}

export function buildDynamicCategories(
  tiposConteudoOptions: CatalogVocabularyDto[],
  catalogEntries: RichCatalogEntry[],
  locale: string = 'pt',
): DirectionCategory[] {
  const tipoDisplayMap = getTipoConteudoDisplay(locale);
  return tiposConteudoOptions.map((vocab) => {
    const displayValue = tipoDisplayMap[vocab.value] ?? vocab.value;
    const label = locale === 'en' ? vocab.labelEn : vocab.labelPt;
    const options: DirectionOption[] = catalogEntries
      .filter((e) => e.tipoRecurso === displayValue)
      .map((entry) => ({
        id: `catalog-${entry.catalogId ?? entry.id}`,
        titleKey: entry.titulo ?? '',
        descriptionKey: entry.descricaoCurta ?? '',
        url: entry.linkPrincipal ?? '',
        external: true,
      }));
    return {
      id: `catalog-tipo-${vocab.value}`,
      titleKey: label,
      descriptionKey: label,
      options,
    };
  });
}

export function buildCategoryTagsMap(
  dynamicCategories: DirectionCategory[],
  catalogEntries: RichCatalogEntry[],
  locale: string = 'pt',
): Record<string, string[]> {
  const tipoDisplayMap = getTipoConteudoDisplay(locale);
  const map: Record<string, string[]> = {};
  dynamicCategories.forEach((cat) => {
    const value = cat.id.replace('catalog-tipo-', '');
    const displayValue = tipoDisplayMap[value] ?? value;
    const matchingEntries = catalogEntries.filter((e) => e.tipoRecurso === displayValue);
    map[cat.id] = [
      ...new Set([
        value.toLowerCase(),
        cat.titleKey.toLowerCase(),
        ...matchingEntries.flatMap((e) => e.palavrasChave ?? []).filter(Boolean),
      ]),
    ];
  });
  return map;
}

export interface CatalogFacets {
  tipoConteudo: Record<string, number>;
  sistemaFonte: Record<string, number>;
  ambitoTerritorial: Record<string, number>;
  temas: Record<string, number>;
  publicoAlvo: Record<string, number>;
}

const TIPO_CONTEUDO_REVERSE: Record<string, string> = Object.fromEntries(
  Object.entries(TIPO_CONTEUDO_DISPLAY).map(([k, v]) => [v, k]),
);

// Combined reverse map that includes both PT and EN display values,
// so facets work correctly regardless of which locale the entries are in.
const TIPO_CONTEUDO_REVERSE_COMBINED: Record<string, string> = {
  ...TIPO_CONTEUDO_REVERSE,
  ...Object.fromEntries(
    Object.entries(TIPO_CONTEUDO_DISPLAY_EN).map(([k, v]) => [v, k]),
  ),
};

export function computeFacets(entries: RichCatalogEntry[]): CatalogFacets {
  const facets: CatalogFacets = {
    tipoConteudo: {},
    sistemaFonte: {},
    ambitoTerritorial: {},
    temas: {},
    publicoAlvo: {},
  };

  for (const entry of entries) {
    if (entry.tipoRecurso) {
      const enumVal = TIPO_CONTEUDO_REVERSE_COMBINED[entry.tipoRecurso];
      if (enumVal) {
        facets.tipoConteudo[enumVal] = (facets.tipoConteudo[enumVal] ?? 0) + 1;
      }
    }

    const allTemas = [entry.temaPrincipal, ...(entry.temasSecundarios ?? [])].filter(
      (t): t is string => Boolean(t),
    );
    for (const tema of allTemas) {
      facets.temas[tema] = (facets.temas[tema] ?? 0) + 1;
    }

    for (const sf of entry.sistemaFonte ?? []) {
      facets.sistemaFonte[sf] = (facets.sistemaFonte[sf] ?? 0) + 1;
    }

    if (entry.ambitoTerritorial) {
      facets.ambitoTerritorial[entry.ambitoTerritorial] =
        (facets.ambitoTerritorial[entry.ambitoTerritorial] ?? 0) + 1;
    }

    for (const p of entry.publicoAlvo ?? []) {
      facets.publicoAlvo[p] = (facets.publicoAlvo[p] ?? 0) + 1;
    }
  }

  return facets;
}

export interface ActiveFilters {
  tipoConteudo: string[];
  temas: string[];
  sistemaFonte: string[];
  ambitoTerritorial: string[];
  publicoAlvo: string[];
}

export function applyClientSideFilters(
  entries: RichCatalogEntry[],
  filters: ActiveFilters,
  locale: string = 'pt',
): RichCatalogEntry[] {
  const active = (arr: string[]) => arr.length > 0;
  const tipoDisplayMap = getTipoConteudoDisplay(locale);

  if (
    !active(filters.tipoConteudo) &&
    !active(filters.temas) &&
    !active(filters.sistemaFonte) &&
    !active(filters.ambitoTerritorial) &&
    !active(filters.publicoAlvo)
  ) {
    return entries;
  }

  return entries.filter((entry) => {
    if (active(filters.tipoConteudo)) {
      const matched = filters.tipoConteudo.some(
        (v) => tipoDisplayMap[v] === entry.tipoRecurso,
      );
      if (!matched) return false;
    }

    if (active(filters.temas)) {
      const entryTemas = [entry.temaPrincipal, ...(entry.temasSecundarios ?? [])].filter(
        (t): t is string => Boolean(t),
      );
      if (!entryTemas.some((t) => filters.temas.includes(t))) return false;
    }

    if (active(filters.sistemaFonte)) {
      if (!(entry.sistemaFonte ?? []).some(sf => filters.sistemaFonte.includes(sf))) return false;
    }

    if (active(filters.ambitoTerritorial)) {
      if (
        !entry.ambitoTerritorial ||
        !filters.ambitoTerritorial.includes(entry.ambitoTerritorial)
      )
        return false;
    }

    if (active(filters.publicoAlvo)) {
      if (!(entry.publicoAlvo ?? []).some((p) => filters.publicoAlvo.includes(p))) return false;
    }

    return true;
  });
}
