import { describe, it, expect } from 'vitest';
import {
  classifyRegion,
  groupAndSortRegions,
  GROUP_I18N_KEY,
  RegionGroup,
} from './regionUtils';

describe('regionUtils', () => {
  describe('classifyRegion', () => {
    it('should classify NUTS1 URIs', () => {
      expect(
        classifyRegion('https://snig.dgterritorio.pt/rndg/srv/api/registries/vocabularies/external.place.regions/nuts1/Continente')
      ).toBe('nuts1');
    });

    it('should classify NUTS2 URIs', () => {
      expect(
        classifyRegion('https://snig.dgterritorio.pt/rndg/srv/api/registries/vocabularies/external.place.regions/nuts2/Norte')
      ).toBe('nuts2');
    });

    it('should classify country URIs with "country" segment', () => {
      expect(
        classifyRegion('https://snig.dgterritorio.pt/rndg/srv/api/registries/vocabularies/external.place.regions/country/Portugal')
      ).toBe('country');
    });

    it('should classify country URIs with "pais" segment (Portuguese)', () => {
      expect(
        classifyRegion('https://example.com/external.place.regions/pais/Portugal')
      ).toBe('country');
    });

    it('should be case-insensitive for NUTS1', () => {
      expect(classifyRegion('https://example.com/NUTS1/Continente')).toBe('nuts1');
    });

    it('should be case-insensitive for NUTS2', () => {
      expect(classifyRegion('https://example.com/Nuts2/Norte')).toBe('nuts2');
    });

    it('should be case-insensitive for country', () => {
      expect(classifyRegion('https://example.com/COUNTRY/PT')).toBe('country');
    });

    it('should be case-insensitive for pais', () => {
      expect(classifyRegion('https://example.com/PAIS/PT')).toBe('country');
    });

    it('should return null for unknown URI patterns', () => {
      expect(classifyRegion('https://example.com/some-random-uri')).toBeNull();
    });

    it('should return null for empty string', () => {
      expect(classifyRegion('')).toBeNull();
    });

    it('should prioritize nuts1 over country when both appear in URI', () => {
      // NUTS1 check comes first in the function, so it takes precedence
      expect(classifyRegion('https://example.com/nuts1/country/Region')).toBe('nuts1');
    });

    it('should prioritize nuts2 over country when both appear in URI', () => {
      expect(classifyRegion('https://example.com/nuts2/country/Region')).toBe('nuts2');
    });
  });

  describe('GROUP_I18N_KEY', () => {
    it('should have an entry for every RegionGroup', () => {
      const groups: RegionGroup[] = ['country', 'nuts1', 'nuts2'];
      for (const group of groups) {
        expect(GROUP_I18N_KEY).toHaveProperty(group);
        expect(typeof GROUP_I18N_KEY[group]).toBe('string');
        expect(GROUP_I18N_KEY[group].length).toBeGreaterThan(0);
      }
    });

    it('should have exactly 3 entries', () => {
      expect(Object.keys(GROUP_I18N_KEY)).toHaveLength(3);
    });
  });

  describe('groupAndSortRegions', () => {
    it('should return empty array for empty input', () => {
      expect(groupAndSortRegions([])).toEqual([]);
    });

    it('should group regions by their semantic classification', () => {
      const regions = [
        { label: 'Norte', uri: 'https://example.com/nuts2/Norte' },
        { label: 'Continente', uri: 'https://example.com/nuts1/Continente' },
        { label: 'Portugal', uri: 'https://example.com/country/Portugal' },
      ];

      const result = groupAndSortRegions(regions);

      expect(result).toHaveLength(3);
      expect(result[0].group).toBe('country');
      expect(result[0].regions[0].label).toBe('Portugal');
      expect(result[1].group).toBe('nuts1');
      expect(result[1].regions[0].label).toBe('Continente');
      expect(result[2].group).toBe('nuts2');
      expect(result[2].regions[0].label).toBe('Norte');
    });

    it('should sort groups in order: country, nuts1, nuts2', () => {
      const regions = [
        { label: 'Other Region', uri: 'https://example.com/unknown/region' },
        { label: 'Norte', uri: 'https://example.com/nuts2/Norte' },
        { label: 'Portugal', uri: 'https://example.com/country/Portugal' },
        { label: 'Continente', uri: 'https://example.com/nuts1/Continente' },
      ];

      const result = groupAndSortRegions(regions);

      expect(result).toHaveLength(3);
      expect(result[0].group).toBe('country');
      expect(result[1].group).toBe('nuts1');
      expect(result[2].group).toBe('nuts2');
    });

    it('should exclude regions that do not match any known URI pattern', () => {
      const regions = [
        { label: 'Other Region', uri: 'https://example.com/unknown/region' },
        { label: 'Portugal', uri: 'https://example.com/country/Portugal' },
      ];

      const result = groupAndSortRegions(regions);

      expect(result).toHaveLength(1);
      expect(result[0].group).toBe('country');
      expect(result[0].regions).toHaveLength(1);
      expect(result[0].regions[0].label).toBe('Portugal');
    });

    it('should sort regions alphabetically within each group using Portuguese locale', () => {
      const regions = [
        { label: 'Lisboa', uri: 'https://example.com/nuts2/Lisboa' },
        { label: 'Alentejo', uri: 'https://example.com/nuts2/Alentejo' },
        { label: 'Centro', uri: 'https://example.com/nuts2/Centro' },
        { label: 'Norte', uri: 'https://example.com/nuts2/Norte' },
      ];

      const result = groupAndSortRegions(regions);

      expect(result).toHaveLength(1);
      expect(result[0].group).toBe('nuts2');
      expect(result[0].regions.map((r) => r.label)).toEqual([
        'Alentejo',
        'Centro',
        'Lisboa',
        'Norte',
      ]);
    });

    it('should handle a single region', () => {
      const regions = [
        { label: 'Portugal', uri: 'https://example.com/country/Portugal' },
      ];

      const result = groupAndSortRegions(regions);

      expect(result).toHaveLength(1);
      expect(result[0].group).toBe('country');
      expect(result[0].regions).toHaveLength(1);
      expect(result[0].regions[0].label).toBe('Portugal');
    });

    it('should group multiple regions of the same type together', () => {
      const regions = [
        { label: 'Norte', uri: 'https://example.com/nuts2/Norte' },
        { label: 'Centro', uri: 'https://example.com/nuts2/Centro' },
        { label: 'Continente', uri: 'https://example.com/nuts1/Continente' },
      ];

      const result = groupAndSortRegions(regions);

      expect(result).toHaveLength(2);
      expect(result[0].group).toBe('nuts1');
      expect(result[0].regions).toHaveLength(1);
      expect(result[1].group).toBe('nuts2');
      expect(result[1].regions).toHaveLength(2);
    });

    it('should preserve bbox data in grouped regions', () => {
      const regions = [
        {
          label: 'Portugal',
          uri: 'https://example.com/country/Portugal',
          bbox: { west: -9.5, south: 36.9, east: -6.2, north: 42.1 },
        },
      ];

      const result = groupAndSortRegions(regions);

      expect(result[0].regions[0].bbox).toEqual({
        west: -9.5,
        south: 36.9,
        east: -6.2,
        north: 42.1,
      });
    });

    it('should handle regions without bbox', () => {
      const regions = [
        { label: 'Portugal', uri: 'https://example.com/country/Portugal' },
      ];

      const result = groupAndSortRegions(regions);

      expect(result[0].regions[0].bbox).toBeUndefined();
    });

    it('should sort Portuguese accented characters correctly', () => {
      const regions = [
        { label: 'Évora', uri: 'https://example.com/nuts2/evora' },
        { label: 'Aveiro', uri: 'https://example.com/nuts2/aveiro' },
        { label: 'Água', uri: 'https://example.com/nuts2/agua' },
      ];

      const result = groupAndSortRegions(regions);

      // With Portuguese locale, Á should sort near A, É near E
      const labels = result[0].regions.map((r) => r.label);
      expect(labels[0]).toBe('Água');
      expect(labels[1]).toBe('Aveiro');
      // Évora should come after Aveiro but before any F-words
      expect(labels[2]).toBe('Évora');
    });
  });
});