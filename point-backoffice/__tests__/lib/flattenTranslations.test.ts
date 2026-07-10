import { describe, it, expect } from 'vitest';
import { flattenStringLeaves, unflattenStringLeaves } from '../../lib/flattenTranslations';

describe('flattenStringLeaves', () => {
  it('flattens nested objects into dot-path keys', () => {
    const input = { nav: { home: 'Início', about: 'Sobre' }, title: 'Cabeçalho' };
    expect(flattenStringLeaves(input)).toEqual({
      'nav.home': 'Início',
      'nav.about': 'Sobre',
      title: 'Cabeçalho',
    });
  });

  it('handles multiple levels of nesting', () => {
    const input = { a: { b: { c: 'deep' } } };
    expect(flattenStringLeaves(input)).toEqual({ 'a.b.c': 'deep' });
  });

  it('skips non-string leaves such as arrays, numbers, and booleans', () => {
    const input = { title: 'OK', items: ['a', 'b'], count: 3, enabled: true, missing: null };
    expect(flattenStringLeaves(input)).toEqual({ title: 'OK' });
  });

  it('returns an empty object for non-object input', () => {
    expect(flattenStringLeaves(null)).toEqual({});
    expect(flattenStringLeaves(undefined)).toEqual({});
    expect(flattenStringLeaves('just a string')).toEqual({});
  });
});

describe('unflattenStringLeaves', () => {
  it('builds a nested object from dot-path keys', () => {
    const flat = { 'nav.home': 'Início', 'nav.about': 'Sobre', title: 'Cabeçalho' };
    expect(unflattenStringLeaves(flat)).toEqual({
      nav: { home: 'Início', about: 'Sobre' },
      title: 'Cabeçalho',
    });
  });

  it('handles multiple levels of nesting', () => {
    expect(unflattenStringLeaves({ 'a.b.c': 'deep' })).toEqual({ a: { b: { c: 'deep' } } });
  });

  it('round-trips through flatten and unflatten', () => {
    const original = { nav: { home: 'Início', about: { long: 'Sobre nós', short: 'Sobre' } }, title: 'X' };
    expect(unflattenStringLeaves(flattenStringLeaves(original))).toEqual(original);
  });
});
