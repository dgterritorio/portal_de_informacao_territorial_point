import { describe, it, expect } from 'vitest';
import { scoreItem, tabMatch, buildDynamicCategories, buildCategoryTagsMap, computeFacets, applyClientSideFilters, ActiveFilters } from './catalogSearch';
import { RichCatalogEntry, CatalogVocabularyDto } from '@/lib/catalogApi';

// Helper to create a minimal entry for testing
function createEntry(overrides: Partial<RichCatalogEntry> = {}): RichCatalogEntry {
  return {
    id: 1,
    titulo: 'Test Entry',
    descricaoCurta: 'A test entry',
    persona: 'PUBLIC',
    estadoEntrada: 'Ativo',
    displayOrder: 1,
    language: 'pt',
    featuredOnHome: false,
    ...overrides,
  };
}

describe('scoreItem', () => {
  describe('exact match on titulo', () => {
    it('returns 100 for exact match (case-insensitive)', () => {
      const entry = createEntry({ titulo: 'Mapa de Portugal' });
      expect(scoreItem(entry, 'Mapa de Portugal')).toBe(100);
      expect(scoreItem(entry, 'mapa de portugal')).toBe(100);
      expect(scoreItem(entry, 'MAPA DE PORTUGAL')).toBe(100);
    });

    it('trims whitespace in query', () => {
      const entry = createEntry({ titulo: 'Test Entry' });
      expect(scoreItem(entry, '  Test Entry  ')).toBe(100);
    });

    it('returns 0 for non-exact match', () => {
      const entry = createEntry({ titulo: 'Mapa de Portugal' });
      expect(scoreItem(entry, 'Mapa')).not.toBe(100);
    });
  });

  describe('titulo starts with query', () => {
    it('returns 80 when titulo starts with query', () => {
      const entry = createEntry({ titulo: 'Mapa de Portugal Continental' });
      expect(scoreItem(entry, 'Mapa')).toBe(80);
    });

    it('is case-insensitive', () => {
      const entry = createEntry({ titulo: 'Mapa de Portugal Continental' });
      expect(scoreItem(entry, 'mapa')).toBe(80);
    });

    it('does not match if query is in the middle', () => {
      const entry = createEntry({ titulo: 'Portuguese Mapa Sistema' });
      const score = scoreItem(entry, 'Mapa');
      expect(score).not.toBe(80);
    });
  });

  describe('titulo contains query', () => {
    it('returns 60 when titulo contains query but does not start with it', () => {
      const entry = createEntry({ titulo: 'Sistema de Mapa' });
      expect(scoreItem(entry, 'Mapa')).toBe(60);
    });

    it('is case-insensitive', () => {
      const entry = createEntry({ titulo: 'Sistema de Mapa Portugal' });
      expect(scoreItem(entry, 'mapa')).toBe(60);
    });
  });

  describe('sigla match', () => {
    it('returns 70 for sigla match', () => {
      const entry = createEntry({ sigla: 'SNIG' });
      expect(scoreItem(entry, 'SNIG')).toBe(70);
    });

    it('is case-insensitive', () => {
      const entry = createEntry({ sigla: 'SNIG' });
      expect(scoreItem(entry, 'snig')).toBe(70);
    });

    it('handles partial sigla match', () => {
      const entry = createEntry({ sigla: 'SNIG-PT' });
      expect(scoreItem(entry, 'SNIG')).toBe(70);
    });

    it('returns 0 if sigla does not match', () => {
      const entry = createEntry({ sigla: 'SNIG' });
      expect(scoreItem(entry, 'API')).toBe(0);
    });

    it('uses titulo exact match over sigla', () => {
      const entry = createEntry({ titulo: 'SNIG Portal', sigla: 'SNIG' });
      // Should get 100 for exact titulo match, not 70 from sigla
      expect(scoreItem(entry, 'SNIG Portal')).toBe(100);
    });

    it('sigla exact match (70) beats titulo contains (60)', () => {
      const entry = createEntry({
        titulo: 'Portal da API de Dados', // titulo contains 'api' → would score 60
        sigla: 'API', // sigla exact match → should score 70
      });
      // max(70, 60) = 70
      expect(scoreItem(entry, 'api')).toBe(70);
    });
  });

  describe('questoesAssociadas match', () => {
    it('returns 40 when query matches an associated question', () => {
      const entry = createEntry({
        questoesAssociadas: ['Como acesso dados?', 'Quais são os formatos disponíveis?'],
      });
      expect(scoreItem(entry, 'dados')).toBe(40);
    });

    it('is case-insensitive', () => {
      const entry = createEntry({
        questoesAssociadas: ['How to access DATA'],
      });
      expect(scoreItem(entry, 'data')).toBe(40);
    });

    it('handles partial matches in questions', () => {
      const entry = createEntry({
        questoesAssociadas: ['Como fazer download?'],
      });
      expect(scoreItem(entry, 'download')).toBe(40);
    });
  });

  describe('palavrasChave match', () => {
    it('returns 30 when query matches a keyword', () => {
      const entry = createEntry({
        palavrasChave: ['cartografia', 'geoespacial', 'Portugal'],
      });
      expect(scoreItem(entry, 'geoespacial')).toBe(30);
    });

    it('is case-insensitive', () => {
      const entry = createEntry({
        palavrasChave: ['Cartografia'],
      });
      expect(scoreItem(entry, 'cartografia')).toBe(30);
    });

    it('handles partial keyword matches', () => {
      const entry = createEntry({
        palavrasChave: ['geoespacial'],
      });
      expect(scoreItem(entry, 'espacial')).toBe(30);
    });
  });

  describe('descricaoCurta match', () => {
    it('returns 20 when query matches in description', () => {
      const entry = createEntry({
        descricaoCurta: 'This is a detailed description about mapping',
      });
      expect(scoreItem(entry, 'mapping')).toBe(20);
    });

    it('is case-insensitive', () => {
      const entry = createEntry({
        descricaoCurta: 'Information about CARTOGRAPHY and maps',
      });
      expect(scoreItem(entry, 'cartography')).toBe(20);
    });
  });

  describe('tipoRecurso match', () => {
    it('returns 10 when query matches tipoRecurso', () => {
      const entry = createEntry({ tipoRecurso: 'Plataforma' });
      expect(scoreItem(entry, 'Plataforma')).toBe(10);
    });

    it('is case-insensitive', () => {
      const entry = createEntry({ tipoRecurso: 'API / serviço' });
      expect(scoreItem(entry, 'api')).toBe(10);
    });
  });

  describe('no match', () => {
    it('returns 0 when query does not match any field', () => {
      const entry = createEntry({
        titulo: 'Mapa Portugal',
        sigla: 'MP',
        descricaoCurta: 'Portuguese map',
        questoesAssociadas: ['Como usar?'],
        palavrasChave: ['mapa', 'portugal'],
        tipoRecurso: 'Plataforma',
      });
      expect(scoreItem(entry, 'xyz')).toBe(0);
    });
  });

  describe('empty query', () => {
    it('returns 0 for empty query string', () => {
      const entry = createEntry({ titulo: 'Any Title' });
      expect(scoreItem(entry, '')).toBe(0);
    });

    it('returns 0 for whitespace-only query', () => {
      const entry = createEntry({ titulo: 'Any Title' });
      expect(scoreItem(entry, '   ')).toBe(0);
    });
  });

  describe('prioridadeResultados bonus', () => {
    it('adds 15 points when prioridadeResultados is "Alta"', () => {
      const entry = createEntry({
        titulo: 'Test',
        prioridadeResultados: 'Alta',
      });
      // Exact match (100) + priority bonus (15)
      expect(scoreItem(entry, 'Test')).toBe(115);
    });

    it('adds 15 points when prioridadeResultados is "High" (English)', () => {
      const entry = createEntry({
        titulo: 'Test',
        prioridadeResultados: 'High',
      });
      // Exact match (100) + priority bonus (15)
      expect(scoreItem(entry, 'Test')).toBe(115);
    });

    it('adds 0 points when prioridadeResultados is not "Alta" or "High"', () => {
      const entry = createEntry({
        titulo: 'Test',
        prioridadeResultados: 'Média',
      });
      expect(scoreItem(entry, 'Test')).toBe(100);
    });

    it('works with other match types', () => {
      const entry = createEntry({
        titulo: 'Sistema de Teste',
        prioridadeResultados: 'Alta',
      });
      // Contains match (60) + priority bonus (15)
      expect(scoreItem(entry, 'Teste')).toBe(75);
    });
  });

  describe('featuredOnHome bonus', () => {
    it('adds 5 points when featuredOnHome is true', () => {
      const entry = createEntry({
        titulo: 'Test',
        featuredOnHome: true,
      });
      // Exact match (100) + featured bonus (5)
      expect(scoreItem(entry, 'Test')).toBe(105);
    });

    it('adds 0 points when featuredOnHome is false', () => {
      const entry = createEntry({
        titulo: 'Test',
        featuredOnHome: false,
      });
      expect(scoreItem(entry, 'Test')).toBe(100);
    });

    it('stacks with priority bonus', () => {
      const entry = createEntry({
        titulo: 'Test',
        prioridadeResultados: 'Alta',
        featuredOnHome: true,
      });
      // Exact match (100) + priority (15) + featured (5)
      expect(scoreItem(entry, 'Test')).toBe(120);
    });
  });

  describe('priority of matching rules', () => {
    it('uses highest matching score (exact match over starts-with)', () => {
      const entry = createEntry({
        titulo: 'Test API',
        sigla: 'API',
      });
      // Exact match on "Test API" gives 100, not 70 from sigla match on "API"
      expect(scoreItem(entry, 'Test API')).toBe(100);
    });

    it('uses starts-with over contains', () => {
      const entry = createEntry({
        titulo: 'System Test Entry',
      });
      expect(scoreItem(entry, 'System')).toBe(80);
    });

    it('uses titulo match over sigla match', () => {
      const entry = createEntry({
        titulo: 'API Portal',
        sigla: 'SNIG',
      });
      // "API" at start of titulo gives 80 (starts-with), not 70 from sigla
      expect(scoreItem(entry, 'API')).toBe(80);
    });
  });
});

describe('tabMatch', () => {
  describe('todos tab', () => {
    it('returns true for any entry', () => {
      expect(tabMatch(createEntry(), 'todos')).toBe(true);
      expect(
        tabMatch(
          createEntry({ tipoRecurso: 'Plataforma' }),
          'todos'
        )
      ).toBe(true);
    });
  });

  describe('web tab', () => {
    it('returns false for any entry', () => {
      expect(tabMatch(createEntry(), 'web')).toBe(false);
      expect(
        tabMatch(
          createEntry({ tipoRecurso: 'Plataforma' }),
          'web'
        )
      ).toBe(false);
    });
  });

  describe('plataformas tab', () => {
    it('matches tipoRecurso "Plataforma"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Plataforma' }), 'plataformas')
      ).toBe(true);
    });

    it('matches tipoRecurso "Visualizador"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Visualizador' }), 'plataformas')
      ).toBe(true);
    });

    it('matches tipoRecurso "Geoportal"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Geoportal' }), 'plataformas')
      ).toBe(true);
    });

    it('is case-insensitive', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'PLATAFORMA' }), 'plataformas')
      ).toBe(true);
    });

    it('does not match other tipoRecurso values', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'API / serviço' }), 'plataformas')
      ).toBe(false);
    });

    it('handles undefined tipoRecurso', () => {
      expect(tabMatch(createEntry({ tipoRecurso: undefined }), 'plataformas')).toBe(false);
    });
  });

  describe('apis tab', () => {
    it('matches tipoRecurso containing "api"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'API / serviço' }), 'apis')
      ).toBe(true);
    });

    it('matches tipoRecurso "API"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'API' }), 'apis')
      ).toBe(true);
    });

    it('matches tipoRecurso "Serviço web"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Serviço web' }), 'apis')
      ).toBe(true);
    });

    it('matches tipoRecurso "Serviço" (without accent)', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Servico web' }), 'apis')
      ).toBe(true);
    });

    it('is case-insensitive', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'api / SERVIÇO' }), 'apis')
      ).toBe(true);
    });

    it('does not match non-API resources', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Documento' }), 'apis')
      ).toBe(false);
    });
  });

  describe('indicadores tab', () => {
    it('matches tipoRecurso "Indicadores"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Indicadores' }), 'indicadores')
      ).toBe(true);
    });

    it('matches tipoRecurso "Indicador"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Indicador' }), 'indicadores')
      ).toBe(true);
    });

    it('matches tipoRecurso "Estatísticas"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Estatísticas' }), 'indicadores')
      ).toBe(true);
    });

    it('matches tipoRecurso "Estatisticas" (without accent)', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Estatisticas' }), 'indicadores')
      ).toBe(true);
    });

    it('matches temaPrincipal "Indicadores"', () => {
      expect(
        tabMatch(
          createEntry({
            tipoRecurso: 'Documento',
            temaPrincipal: 'Indicadores',
          }),
          'indicadores'
        )
      ).toBe(true);
    });

    it('is case-insensitive', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'INDICADOR' }), 'indicadores')
      ).toBe(true);
    });

    it('does not match other tipoRecurso values', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Documento' }), 'indicadores')
      ).toBe(false);
    });
  });

  describe('documentos tab', () => {
    it('matches tipoRecurso "Documento"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Documento' }), 'documentos')
      ).toBe(true);
    });

    it('matches tipoRecurso "Relatório"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Relatório' }), 'documentos')
      ).toBe(true);
    });

    it('matches tipoRecurso "Relatorio" (without accent)', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Relatorio' }), 'documentos')
      ).toBe(true);
    });

    it('matches tipoRecurso "Publicação"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Publicação' }), 'documentos')
      ).toBe(true);
    });

    it('matches tipoRecurso "Publicacao" (without accent)', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Publicacao' }), 'documentos')
      ).toBe(true);
    });

    it('matches tipoRecurso "Ficha"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Ficha' }), 'documentos')
      ).toBe(true);
    });

    it('is case-insensitive', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'DOCUMENTO' }), 'documentos')
      ).toBe(true);
    });

    it('does not match non-document resources', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Plataforma' }), 'documentos')
      ).toBe(false);
    });
  });

  describe('ajuda tab', () => {
    it('matches tipoRecurso "Ajuda"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Ajuda' }), 'ajuda')
      ).toBe(true);
    });

    it('matches tipoRecurso "FAQ"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'FAQ' }), 'ajuda')
      ).toBe(true);
    });

    it('matches tipoRecurso "Tutorial"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Tutorial' }), 'ajuda')
      ).toBe(true);
    });

    it('matches tipoRecurso "Guia"', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Guia' }), 'ajuda')
      ).toBe(true);
    });

    it('matches tipoRecurso "Help" (English)', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Help' }), 'ajuda')
      ).toBe(true);
    });

    it('matches tipoRecurso "Guide" (English)', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Guide' }), 'ajuda')
      ).toBe(true);
    });

    it('matches temaPrincipal "Ajuda"', () => {
      expect(
        tabMatch(
          createEntry({
            tipoRecurso: 'Documento',
            temaPrincipal: 'Ajuda',
          }),
          'ajuda'
        )
      ).toBe(true);
    });

    it('is case-insensitive', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'TUTORIAL' }), 'ajuda')
      ).toBe(true);
    });

    it('does not match non-help resources', () => {
      expect(
        tabMatch(createEntry({ tipoRecurso: 'Plataforma' }), 'ajuda')
      ).toBe(false);
    });
  });

  describe('unknown tab', () => {
    it('returns false for unknown tab names', () => {
      expect(tabMatch(createEntry(), 'unknown')).toBe(false);
      expect(tabMatch(createEntry(), 'custom')).toBe(false);
      expect(tabMatch(createEntry(), '')).toBe(false);
    });
  });

  describe('English tipoRecurso values', () => {
    it('matches "Platform" for plataformas tab', () => {
      expect(tabMatch(createEntry({ tipoRecurso: 'Platform' }), 'plataformas')).toBe(true);
    });

    it('matches "Viewer" for plataformas tab', () => {
      expect(tabMatch(createEntry({ tipoRecurso: 'Viewer' }), 'plataformas')).toBe(true);
    });

    it('matches "API / service" for apis tab', () => {
      expect(tabMatch(createEntry({ tipoRecurso: 'API / service' }), 'apis')).toBe(true);
    });

    it('matches "Web service" for apis tab', () => {
      expect(tabMatch(createEntry({ tipoRecurso: 'Web service' }), 'apis')).toBe(true);
    });

    it('matches "Indicator" for indicadores tab', () => {
      expect(tabMatch(createEntry({ tipoRecurso: 'Indicator' }), 'indicadores')).toBe(true);
    });

    it('matches "Statistics" for indicadores tab', () => {
      expect(tabMatch(createEntry({ tipoRecurso: 'Statistics' }), 'indicadores')).toBe(true);
    });

    it('matches "Document" for documentos tab', () => {
      expect(tabMatch(createEntry({ tipoRecurso: 'Document' }), 'documentos')).toBe(true);
    });

    it('matches "Report" for documentos tab', () => {
      expect(tabMatch(createEntry({ tipoRecurso: 'Report' }), 'documentos')).toBe(true);
    });

    it('matches "Publication" for documentos tab', () => {
      expect(tabMatch(createEntry({ tipoRecurso: 'Publication' }), 'documentos')).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('handles undefined tipoRecurso', () => {
      const entry = createEntry({ tipoRecurso: undefined });
      expect(tabMatch(entry, 'plataformas')).toBe(false);
      expect(tabMatch(entry, 'apis')).toBe(false);
      expect(tabMatch(entry, 'todos')).toBe(true);
      expect(tabMatch(entry, 'web')).toBe(false);
    });

    it('handles undefined temaPrincipal', () => {
      const entry = createEntry({ temaPrincipal: undefined });
      expect(tabMatch(entry, 'indicadores')).toBe(false);
      expect(tabMatch(entry, 'ajuda')).toBe(false);
    });

    it('handles both tipoRecurso and temaPrincipal matches', () => {
      const entry = createEntry({
        tipoRecurso: 'Documento',
        temaPrincipal: 'Ajuda',
      });
      // Should match ajuda because temaPrincipal matches
      expect(tabMatch(entry, 'ajuda')).toBe(true);
    });
  });
});

// ─── fixtures ────────────────────────────────────────────────────────────────

const mockVocab: CatalogVocabularyDto[] = [
  { vocabularyType: 'TIPO_CONTEUDO', value: 'PLATAFORMA',     labelPt: 'Plataforma',       labelEn: 'Platform'  },
  { vocabularyType: 'TIPO_CONTEUDO', value: 'VISUALIZADOR',   labelPt: 'Visualizador',     labelEn: 'Viewer'    },
  { vocabularyType: 'TIPO_CONTEUDO', value: 'CONJUNTO_DADOS', labelPt: 'Conjunto de dados', labelEn: 'Dataset'   },
];

// ─── buildDynamicCategories ──────────────────────────────────────────────────

describe('buildDynamicCategories', () => {
  it('returns one DirectionCategory per vocabulary entry', () => {
    const result = buildDynamicCategories(mockVocab, []);
    expect(result).toHaveLength(3);
  });

  it('returns empty array when vocabulary is empty', () => {
    const result = buildDynamicCategories([], []);
    expect(result).toHaveLength(0);
  });

  it('sets id as catalog-tipo-{value}', () => {
    const result = buildDynamicCategories(mockVocab, []);
    expect(result[0].id).toBe('catalog-tipo-PLATAFORMA');
    expect(result[1].id).toBe('catalog-tipo-VISUALIZADOR');
  });

  it('sets titleKey and descriptionKey to labelPt', () => {
    const result = buildDynamicCategories(mockVocab, []);
    expect(result[0].titleKey).toBe('Plataforma');
    expect(result[0].descriptionKey).toBe('Plataforma');
  });

  it('sets titleKey and descriptionKey to labelEn when locale is en', () => {
    const result = buildDynamicCategories(mockVocab, [], 'en');
    expect(result[0].titleKey).toBe('Platform');
    expect(result[0].descriptionKey).toBe('Platform');
    expect(result[1].titleKey).toBe('Viewer');
    expect(result[2].titleKey).toBe('Dataset');
  });

  it('populates options with entries whose tipoRecurso matches the vocabulary display value', () => {
    const entries = [
      createEntry({ id: 0, catalogId: 'CAT-001', titulo: 'SNIG', tipoRecurso: 'Plataforma', linkPrincipal: 'https://snig.pt' }),
      createEntry({ id: 1, catalogId: 'CAT-002', titulo: 'VisualizadorCadastral', tipoRecurso: 'Visualizador', linkPrincipal: 'https://vis.pt' }),
      createEntry({ id: 2, catalogId: 'CAT-003', titulo: 'OutroRecurso', tipoRecurso: 'Documento' }),
    ];
    const result = buildDynamicCategories(mockVocab, entries);

    const plataforma = result.find(c => c.id === 'catalog-tipo-PLATAFORMA')!;
    expect(plataforma.options).toHaveLength(1);
    expect(plataforma.options[0].id).toBe('catalog-CAT-001');
    expect(plataforma.options[0].titleKey).toBe('SNIG');
    expect(plataforma.options[0].url).toBe('https://snig.pt');
    expect(plataforma.options[0].external).toBe(true);

    const visualizador = result.find(c => c.id === 'catalog-tipo-VISUALIZADOR')!;
    expect(visualizador.options).toHaveLength(1);
    expect(visualizador.options[0].id).toBe('catalog-CAT-002');
  });

  it('returns empty options for a vocabulary entry with no matching entries', () => {
    const entries = [
      createEntry({ tipoRecurso: 'Plataforma' }),
    ];
    const result = buildDynamicCategories(mockVocab, entries);
    const conjuntoDados = result.find(c => c.id === 'catalog-tipo-CONJUNTO_DADOS')!;
    expect(conjuntoDados.options).toHaveLength(0);
  });

  it('uses catalogId over numeric id when both present', () => {
    const entries = [
      createEntry({ id: 5, catalogId: 'CAT-999', tipoRecurso: 'Plataforma' }),
    ];
    const result = buildDynamicCategories(mockVocab, entries);
    const plataforma = result.find(c => c.id === 'catalog-tipo-PLATAFORMA')!;
    expect(plataforma.options[0].id).toBe('catalog-CAT-999');
  });

  it('falls back to numeric id when catalogId is absent', () => {
    const entries = [
      createEntry({ id: 7, catalogId: undefined, tipoRecurso: 'Plataforma' }),
    ];
    const result = buildDynamicCategories(mockVocab, entries);
    const plataforma = result.find(c => c.id === 'catalog-tipo-PLATAFORMA')!;
    expect(plataforma.options[0].id).toBe('catalog-7');
  });

  it('includes all matching entries as separate options', () => {
    const entries = [
      createEntry({ id: 1, catalogId: 'CAT-001', tipoRecurso: 'Plataforma', titulo: 'SNIG' }),
      createEntry({ id: 2, catalogId: 'CAT-002', tipoRecurso: 'Plataforma', titulo: 'MapasPT' }),
    ];
    const result = buildDynamicCategories(mockVocab, entries);
    const plataforma = result.find(c => c.id === 'catalog-tipo-PLATAFORMA')!;
    expect(plataforma.options).toHaveLength(2);
    expect(plataforma.options.map(o => o.id)).toEqual(['catalog-CAT-001', 'catalog-CAT-002']);
  });

  it('populates options with entries whose tipoRecurso matches the English display value (EN)', () => {
    const entries = [
      createEntry({ id: 0, catalogId: 'CAT-001', titulo: 'SNIG', tipoRecurso: 'Platform', linkPrincipal: 'https://snig.pt' }),
      createEntry({ id: 1, catalogId: 'CAT-002', titulo: 'CadastralViewer', tipoRecurso: 'Viewer', linkPrincipal: 'https://vis.pt' }),
    ];
    const result = buildDynamicCategories(mockVocab, entries, 'en');

    const platform = result.find(c => c.id === 'catalog-tipo-PLATAFORMA')!;
    expect(platform.options).toHaveLength(1);
    expect(platform.options[0].titleKey).toBe('SNIG');

    const viewer = result.find(c => c.id === 'catalog-tipo-VISUALIZADOR')!;
    expect(viewer.options).toHaveLength(1);
    expect(viewer.options[0].titleKey).toBe('CadastralViewer');
  });
});

// ─── buildCategoryTagsMap ─────────────────────────────────────────────────────

describe('buildCategoryTagsMap', () => {
  const categories = [
    {
      id: 'catalog-tipo-PLATAFORMA',
      titleKey: 'Plataforma',
      descriptionKey: 'Plataforma',
      options: [],
    },
    {
      id: 'catalog-tipo-VISUALIZADOR',
      titleKey: 'Visualizador',
      descriptionKey: 'Visualizador',
      options: [],
    },
  ];

  it('creates one map entry per category', () => {
    const result = buildCategoryTagsMap(categories, []);
    expect(Object.keys(result)).toHaveLength(2);
    expect(result).toHaveProperty('catalog-tipo-PLATAFORMA');
    expect(result).toHaveProperty('catalog-tipo-VISUALIZADOR');
  });

  it('includes the vocabulary value (lowercased) in tags', () => {
    const result = buildCategoryTagsMap(categories, []);
    expect(result['catalog-tipo-PLATAFORMA']).toContain('plataforma');
  });

  it('includes the titleKey (lowercased) in tags', () => {
    const result = buildCategoryTagsMap(categories, []);
    expect(result['catalog-tipo-VISUALIZADOR']).toContain('visualizador');
  });

  it('includes palavrasChave from matching entries', () => {
    const entries = [
      createEntry({ tipoRecurso: 'Plataforma', palavrasChave: ['geoespacial', 'cartografia'] }),
    ];
    const result = buildCategoryTagsMap(categories, entries);
    expect(result['catalog-tipo-PLATAFORMA']).toContain('geoespacial');
    expect(result['catalog-tipo-PLATAFORMA']).toContain('cartografia');
  });

  it('does not include palavrasChave from non-matching entries', () => {
    const entries = [
      createEntry({ tipoRecurso: 'Visualizador', palavrasChave: ['visualização'] }),
    ];
    const result = buildCategoryTagsMap(categories, entries);
    expect(result['catalog-tipo-PLATAFORMA']).not.toContain('visualização');
  });

  it('deduplicates palavrasChave', () => {
    const entries = [
      createEntry({ tipoRecurso: 'Plataforma', palavrasChave: ['snig', 'snig'] }),
      createEntry({ tipoRecurso: 'Plataforma', palavrasChave: ['snig'] }),
    ];
    const result = buildCategoryTagsMap(categories, entries);
    const snigCount = result['catalog-tipo-PLATAFORMA'].filter(t => t === 'snig').length;
    expect(snigCount).toBe(1);
  });

  it('always has at least the vocabulary value tag even with no matching entries', () => {
    const result = buildCategoryTagsMap(categories, []);
    expect(result['catalog-tipo-PLATAFORMA'].length).toBeGreaterThanOrEqual(1);
    expect(result['catalog-tipo-PLATAFORMA']).toContain('plataforma');
  });
});

describe('computeFacets', () => {
  it('returns empty records for all dimensions when entries is empty', () => {
    const result = computeFacets([]);
    expect(result).toEqual({
      tipoConteudo: {},
      sistemaFonte: {},
      ambitoTerritorial: {},
      temas: {},
      publicoAlvo: {},
    });
  });

  it('counts tipoConteudo by reverse-mapping tipoRecurso display string to enum value', () => {
    const result = computeFacets([createEntry({ tipoRecurso: 'Plataforma' })]);
    expect(result.tipoConteudo).toEqual({ PLATAFORMA: 1 });
  });

  it('counts tipoConteudo by reverse-mapping English tipoRecurso display string to enum value', () => {
    const result = computeFacets([createEntry({ tipoRecurso: 'Platform' })]);
    expect(result.tipoConteudo).toEqual({ PLATAFORMA: 1 });
  });

  it('accumulates tipoConteudo count across multiple matching entries', () => {
    const result = computeFacets([
      createEntry({ tipoRecurso: 'Plataforma' }),
      createEntry({ tipoRecurso: 'Plataforma' }),
      createEntry({ tipoRecurso: 'Visualizador' }),
    ]);
    expect(result.tipoConteudo['PLATAFORMA']).toBe(2);
    expect(result.tipoConteudo['VISUALIZADOR']).toBe(1);
  });

  it('does not count tipoRecurso values absent from TIPO_CONTEUDO_DISPLAY', () => {
    const result = computeFacets([createEntry({ tipoRecurso: 'Desconhecido' })]);
    expect(Object.keys(result.tipoConteudo)).toHaveLength(0);
  });

  it('does not count entries with no tipoRecurso', () => {
    const result = computeFacets([createEntry({ tipoRecurso: undefined })]);
    expect(result.tipoConteudo).toEqual({});
  });

  it('counts temaPrincipal in temas', () => {
    const result = computeFacets([createEntry({ temaPrincipal: 'CARTOGRAFIA' })]);
    expect(result.temas['CARTOGRAFIA']).toBe(1);
  });

  it('counts each value in temasSecundarios as a separate tema', () => {
    const result = computeFacets([
      createEntry({ temaPrincipal: 'CARTOGRAFIA', temasSecundarios: ['SNIG', 'GEODESIA'] }),
    ]);
    expect(result.temas['CARTOGRAFIA']).toBe(1);
    expect(result.temas['SNIG']).toBe(1);
    expect(result.temas['GEODESIA']).toBe(1);
  });

  it('counts each element of sistemaFonte array', () => {
    const result = computeFacets([createEntry({ sistemaFonte: ['SNIG'] })]);
    expect(result.sistemaFonte['SNIG']).toBe(1);
  });

  it('counts multiple sistemaFonte values in a single entry', () => {
    const result = computeFacets([createEntry({ sistemaFonte: ['SNIG', 'SNIT'] })]);
    expect(result.sistemaFonte['SNIG']).toBe(1);
    expect(result.sistemaFonte['SNIT']).toBe(1);
  });

  it('counts ambitoTerritorial directly', () => {
    const result = computeFacets([createEntry({ ambitoTerritorial: 'NACIONAL' })]);
    expect(result.ambitoTerritorial['NACIONAL']).toBe(1);
  });

  it('counts each element of publicoAlvo array', () => {
    const result = computeFacets([createEntry({ publicoAlvo: ['TODOS', 'INVESTIGADOR'] })]);
    expect(result.publicoAlvo['TODOS']).toBe(1);
    expect(result.publicoAlvo['INVESTIGADOR']).toBe(1);
  });

  it('ignores all optional fields when none are set', () => {
    const result = computeFacets([createEntry()]);
    expect(result).toEqual({
      tipoConteudo: {},
      sistemaFonte: {},
      ambitoTerritorial: {},
      temas: {},
      publicoAlvo: {},
    });
  });
});

describe('applyClientSideFilters', () => {
  const noFilters: ActiveFilters = {
    tipoConteudo: [],
    temas: [],
    sistemaFonte: [],
    ambitoTerritorial: [],
    publicoAlvo: [],
  };

  it('returns all entries unchanged when no filters are active', () => {
    const entries = [createEntry({ titulo: 'A' }), createEntry({ titulo: 'B' })];
    expect(applyClientSideFilters(entries, noFilters)).toHaveLength(2);
  });

  it('returns the same array reference when no filters are active', () => {
    const entries = [createEntry()];
    expect(applyClientSideFilters(entries, noFilters)).toBe(entries);
  });

  it('includes entry whose tipoRecurso matches the selected tipoConteudo', () => {
    const entry = createEntry({ tipoRecurso: 'Plataforma' });
    const result = applyClientSideFilters([entry], { ...noFilters, tipoConteudo: ['PLATAFORMA'] });
    expect(result).toHaveLength(1);
  });

  it('excludes entry whose tipoRecurso does not match the selected tipoConteudo', () => {
    const entry = createEntry({ tipoRecurso: 'Visualizador' });
    const result = applyClientSideFilters([entry], { ...noFilters, tipoConteudo: ['PLATAFORMA'] });
    expect(result).toHaveLength(0);
  });

  it('excludes entry with no tipoRecurso when tipoConteudo filter is active', () => {
    const entry = createEntry({ tipoRecurso: undefined });
    const result = applyClientSideFilters([entry], { ...noFilters, tipoConteudo: ['PLATAFORMA'] });
    expect(result).toHaveLength(0);
  });

  it('includes entry when temaPrincipal matches selected tema', () => {
    const entry = createEntry({ temaPrincipal: 'CARTOGRAFIA' });
    const result = applyClientSideFilters([entry], { ...noFilters, temas: ['CARTOGRAFIA'] });
    expect(result).toHaveLength(1);
  });

  it('includes entry when any temasSecundarios value matches selected tema', () => {
    const entry = createEntry({ temaPrincipal: 'SNIG', temasSecundarios: ['CARTOGRAFIA'] });
    const result = applyClientSideFilters([entry], { ...noFilters, temas: ['CARTOGRAFIA'] });
    expect(result).toHaveLength(1);
  });

  it('excludes entry when no tema matches', () => {
    const entry = createEntry({ temaPrincipal: 'SNIG', temasSecundarios: ['GEODESIA'] });
    const result = applyClientSideFilters([entry], { ...noFilters, temas: ['CARTOGRAFIA'] });
    expect(result).toHaveLength(0);
  });

  it('filters by sistemaFonte with array overlap', () => {
    const match = createEntry({ sistemaFonte: ['SNIG'] });
    const noMatch = createEntry({ sistemaFonte: ['SNIT'] });
    const result = applyClientSideFilters([match, noMatch], { ...noFilters, sistemaFonte: ['SNIG'] });
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(match);
  });

  it('includes entry when any sistemaFonte element matches filter', () => {
    const entry = createEntry({ sistemaFonte: ['SNIG', 'SNIT'] });
    const result = applyClientSideFilters([entry], { ...noFilters, sistemaFonte: ['SNIT'] });
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(entry);
  });

  it('filters by ambitoTerritorial with exact match', () => {
    const match = createEntry({ ambitoTerritorial: 'NACIONAL' });
    const noMatch = createEntry({ ambitoTerritorial: 'REGIONAL' });
    const result = applyClientSideFilters([match, noMatch], { ...noFilters, ambitoTerritorial: ['NACIONAL'] });
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(match);
  });

  it('includes entry when any publicoAlvo element matches', () => {
    const entry = createEntry({ publicoAlvo: ['TODOS', 'INVESTIGADOR'] });
    const result = applyClientSideFilters([entry], { ...noFilters, publicoAlvo: ['INVESTIGADOR'] });
    expect(result).toHaveLength(1);
  });

  it('applies AND logic across dimensions — entry must satisfy every active filter', () => {
    const matchBoth = createEntry({ tipoRecurso: 'Plataforma', sistemaFonte: ['SNIG'] });
    const matchTipoOnly = createEntry({ tipoRecurso: 'Plataforma', sistemaFonte: ['SNIT'] });
    const result = applyClientSideFilters(
      [matchBoth, matchTipoOnly],
      { ...noFilters, tipoConteudo: ['PLATAFORMA'], sistemaFonte: ['SNIG'] },
    );
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(matchBoth);
  });

  it('applies OR logic within a dimension — any matching value satisfies the filter', () => {
    const platform = createEntry({ tipoRecurso: 'Plataforma' });
    const viewer = createEntry({ tipoRecurso: 'Visualizador' });
    const doc = createEntry({ tipoRecurso: 'Documento' });
    const result = applyClientSideFilters(
      [platform, viewer, doc],
      { ...noFilters, tipoConteudo: ['PLATAFORMA', 'VISUALIZADOR'] },
    );
    expect(result).toHaveLength(2);
    expect(result).toContain(platform);
    expect(result).toContain(viewer);
  });

  it('includes entry whose tipoRecurso matches the selected tipoConteudo (EN)', () => {
    const entry = createEntry({ tipoRecurso: 'Platform' });
    const result = applyClientSideFilters([entry], { ...noFilters, tipoConteudo: ['PLATAFORMA'] }, 'en');
    expect(result).toHaveLength(1);
  });

  it('applies OR logic within a dimension with English tipoRecurso values', () => {
    const platform = createEntry({ tipoRecurso: 'Platform' });
    const viewer = createEntry({ tipoRecurso: 'Viewer' });
    const doc = createEntry({ tipoRecurso: 'Document' });
    const result = applyClientSideFilters(
      [platform, viewer, doc],
      { ...noFilters, tipoConteudo: ['PLATAFORMA', 'VISUALIZADOR'] },
      'en',
    );
    expect(result).toHaveLength(2);
    expect(result).toContain(platform);
    expect(result).toContain(viewer);
  });
});
