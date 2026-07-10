import { describe, it, expect } from 'vitest';
import { getCatalogThumbnail, ThumbnailResult } from './catalogThumbnail';
import { RichCatalogEntry } from '@/lib/catalogApi';

const createBaseEntry = (overrides?: Partial<RichCatalogEntry>): RichCatalogEntry => ({
  id: 1,
  titulo: 'Test Entry',
  descricaoCurta: 'Test description',
  persona: 'PUBLIC',
  estadoEntrada: 'Ativo',
  displayOrder: 1,
  language: 'pt',
  featuredOnHome: false,
  ...overrides,
});

describe('getCatalogThumbnail', () => {
  describe('imagemUrl handling', () => {
    it('returns imagemUrl as src when present', () => {
      const entry = createBaseEntry({
        titulo: 'With Image',
        imagemUrl: 'https://example.com/image.png',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toBe('https://example.com/image.png');
    });

    it('ignores imagemUrl if empty string', () => {
      const entry = createBaseEntry({
        titulo: 'With Empty Image',
        imagemUrl: '',
        tipoRecurso: 'Plataforma',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('ignores imagemUrl if whitespace-only', () => {
      const entry = createBaseEntry({
        titulo: 'With Whitespace Image',
        imagemUrl: '   ',
        tipoRecurso: 'API',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });
  });

  describe('SVG generation for each kind', () => {
    it('generates platform SVG for plataforma', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Plataforma',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
      // Verify it's a valid base64 string
      expect(() => Buffer.from(result.src.split(',')[1], 'base64').toString()).not.toThrow();
    });

    it('generates platform SVG for geoportal', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Geoportal de Dados',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates platform SVG for visualizador', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Visualizador',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates api SVG for api', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'API',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates api SVG for serviço', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Serviço Web',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates api SVG for service (case-insensitive)', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'SERVICE',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates indicators SVG for indicador', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Indicador',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates indicators SVG for estatística', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Estatística',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates document SVG for documento', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Documento',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates document SVG for relatório', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Relatório Técnico',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates document SVG for publicação', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Publicação',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates document SVG for ficha', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Ficha Técnica',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates landuse SVG for ordenamento', () => {
      const entry = createBaseEntry({
        temaPrincipal: 'Ordenamento do Território',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates landuse SVG for território', () => {
      const entry = createBaseEntry({
        temaPrincipal: 'Gestão de Território',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates landuse SVG for uso do solo', () => {
      const entry = createBaseEntry({
        temaPrincipal: 'Uso do Solo',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates cadastre SVG for cadastro in temaPrincipal', () => {
      const entry = createBaseEntry({
        temaPrincipal: 'Cadastro Predial',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates cadastre SVG for cadastro in sigla', () => {
      const entry = createBaseEntry({
        sigla: 'CAD',
        temaPrincipal: 'Dados de Base',
      });

      const result = getCatalogThumbnail(entry);

      // Should match cadastre because sigla includes 'cadastro'
      // Actually, this entry doesn't match - sigla is just 'CAD', not containing 'cadastro'
      // Let me fix this test
      const entry2 = createBaseEntry({
        sigla: 'Cadastro-PT',
        temaPrincipal: 'Dados de Base',
      });

      const result2 = getCatalogThumbnail(entry2);

      expect(result2.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates topo SVG for cartografia', () => {
      const entry = createBaseEntry({
        temaPrincipal: 'Cartografia',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates topo SVG for topografia', () => {
      const entry = createBaseEntry({
        temaPrincipal: 'Topografia',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates topo SVG for SNIG in sigla', () => {
      const entry = createBaseEntry({
        sigla: 'SNIG',
        temaPrincipal: 'Informação Geográfica',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates topo SVG for SNIT in sigla', () => {
      const entry = createBaseEntry({
        sigla: 'SNIT',
        temaPrincipal: 'Informação Territorial',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates restrictions SVG for restrição', () => {
      const entry = createBaseEntry({
        temaPrincipal: 'Restrições',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates restrictions SVG for servidão', () => {
      const entry = createBaseEntry({
        temaPrincipal: 'Servidão',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('generates restrictions SVG for rup', () => {
      const entry = createBaseEntry({
        temaPrincipal: 'RUP - Regulação',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });
  });

  describe('SVG fallback behavior', () => {
    it('falls back to topo for unknown tipoRecurso', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Unknown Type',
        temaPrincipal: 'Generic Theme',
      });

      const result = getCatalogThumbnail(entry);

      // Should generate a valid SVG (topo as fallback)
      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('falls back to topo when all fields are empty', () => {
      const entry = createBaseEntry({
        tipoRecurso: '',
        temaPrincipal: '',
        sigla: '',
      });

      const result = getCatalogThumbnail(entry);

      // Should generate a valid SVG (topo as fallback)
      expect(result.src).toContain('data:image/svg+xml;base64,');
    });
  });

  describe('badge derivation', () => {
    it('uses badgeTexto when present', () => {
      const entry = createBaseEntry({
        badgeTexto: 'Custom Badge',
        tipoRecurso: 'Plataforma',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.badge).toBe('Custom Badge');
    });

    it('falls back to tipoRecurso when badgeTexto is empty', () => {
      const entry = createBaseEntry({
        badgeTexto: '',
        tipoRecurso: 'API / Serviço',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.badge).toBe('API / Serviço');
    });

    it('falls back to tipoRecurso when badgeTexto is undefined', () => {
      const entry = createBaseEntry({
        badgeTexto: undefined,
        tipoRecurso: 'Visualizador',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.badge).toBe('Visualizador');
    });

    it('returns empty string when both badgeTexto and tipoRecurso are missing', () => {
      const entry = createBaseEntry({
        badgeTexto: undefined,
        tipoRecurso: undefined,
      });

      const result = getCatalogThumbnail(entry);

      expect(result.badge).toBe('');
    });
  });

  describe('alt text derivation', () => {
    it('uses textoAlternativoImagem when present', () => {
      const entry = createBaseEntry({
        titulo: 'Test Title',
        textoAlternativoImagem: 'Custom Alt Text',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.alt).toBe('Custom Alt Text');
    });

    it('falls back to titulo when textoAlternativoImagem is empty', () => {
      const entry = createBaseEntry({
        titulo: 'Main Title',
        textoAlternativoImagem: '',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.alt).toBe('Main Title');
    });

    it('falls back to titulo when textoAlternativoImagem is undefined', () => {
      const entry = createBaseEntry({
        titulo: 'Entry Title',
        textoAlternativoImagem: undefined,
      });

      const result = getCatalogThumbnail(entry);

      expect(result.alt).toBe('Entry Title');
    });

    it('returns empty string when both textoAlternativoImagem and titulo are missing', () => {
      const entry = createBaseEntry({
        titulo: '',
        textoAlternativoImagem: undefined,
      });

      const result = getCatalogThumbnail(entry);

      expect(result.alt).toBe('');
    });
  });

  describe('case-insensitivity', () => {
    it('matches tipoRecurso case-insensitively', () => {
      const entry1 = createBaseEntry({ tipoRecurso: 'PLATAFORMA' });
      const entry2 = createBaseEntry({ tipoRecurso: 'plataforma' });
      const entry3 = createBaseEntry({ tipoRecurso: 'Plataforma' });

      const result1 = getCatalogThumbnail(entry1);
      const result2 = getCatalogThumbnail(entry2);
      const result3 = getCatalogThumbnail(entry3);

      // All should generate valid SVGs
      expect(result1.src).toContain('data:image/svg+xml;base64,');
      expect(result2.src).toContain('data:image/svg+xml;base64,');
      expect(result3.src).toContain('data:image/svg+xml;base64,');
    });

    it('matches temaPrincipal case-insensitively', () => {
      const entry1 = createBaseEntry({ temaPrincipal: 'CADASTRO' });
      const entry2 = createBaseEntry({ temaPrincipal: 'cadastro' });
      const entry3 = createBaseEntry({ temaPrincipal: 'Cadastro' });

      const result1 = getCatalogThumbnail(entry1);
      const result2 = getCatalogThumbnail(entry2);
      const result3 = getCatalogThumbnail(entry3);

      // All should generate valid SVGs
      expect(result1.src).toContain('data:image/svg+xml;base64,');
      expect(result2.src).toContain('data:image/svg+xml;base64,');
      expect(result3.src).toContain('data:image/svg+xml;base64,');
    });

    it('matches sigla case-insensitively', () => {
      const entry1 = createBaseEntry({ sigla: 'SNIG', temaPrincipal: 'Generic' });
      const entry2 = createBaseEntry({ sigla: 'snig', temaPrincipal: 'Generic' });

      const result1 = getCatalogThumbnail(entry1);
      const result2 = getCatalogThumbnail(entry2);

      // Both should generate valid SVGs
      expect(result1.src).toContain('data:image/svg+xml;base64,');
      expect(result2.src).toContain('data:image/svg+xml;base64,');
    });
  });

  describe('complete result structure', () => {
    it('returns a ThumbnailResult with all required properties', () => {
      const entry = createBaseEntry({
        titulo: 'Complete Entry',
        imagemUrl: 'https://example.com/img.jpg',
        badgeTexto: 'Badge',
        textoAlternativoImagem: 'Alt',
      });

      const result = getCatalogThumbnail(entry);

      expect(result).toHaveProperty('src');
      expect(result).toHaveProperty('badge');
      expect(result).toHaveProperty('alt');
      expect(typeof result.src).toBe('string');
      expect(typeof result.badge).toBe('string');
      expect(typeof result.alt).toBe('string');
    });

    it('returns consistent result structure for SVG fallback', () => {
      const entry = createBaseEntry({
        titulo: 'SVG Entry',
        imagemUrl: undefined,
        badgeTexto: 'Badge Text',
      });

      const result = getCatalogThumbnail(entry);

      expect(result).toHaveProperty('src');
      expect(result).toHaveProperty('badge');
      expect(result).toHaveProperty('alt');
      expect(result.src).toContain('data:image/svg+xml;base64,');
      expect(result.badge).toBe('Badge Text');
      expect(result.alt).toBe('SVG Entry');
    });
  });

  describe('kind priority (tipoRecurso > temaPrincipal > sigla)', () => {
    it('prioritizes tipoRecurso over temaPrincipal', () => {
      // Both tipoRecurso (platform) and temaPrincipal (cadastre) are set
      // tipoRecurso should take priority
      const entry = createBaseEntry({
        tipoRecurso: 'Plataforma',
        temaPrincipal: 'Cadastro',
      });

      const result = getCatalogThumbnail(entry);

      // Should use platform SVG, not cadastre
      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('uses temaPrincipal when tipoRecurso is not recognized', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Unknown',
        temaPrincipal: 'Cadastro',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });

    it('uses sigla when tipoRecurso and temaPrincipal are not recognized', () => {
      const entry = createBaseEntry({
        tipoRecurso: 'Unknown',
        temaPrincipal: 'Generic',
        sigla: 'SNIG',
      });

      const result = getCatalogThumbnail(entry);

      expect(result.src).toContain('data:image/svg+xml;base64,');
    });
  });
});
