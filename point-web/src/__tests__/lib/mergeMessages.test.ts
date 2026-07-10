import { describe, it, expect } from 'vitest';
import { mergeMessages } from '@/lib/mergeMessages';

describe('mergeMessages', () => {
  it('returns a copy of incoming when existing is undefined', () => {
    const incoming = { header: { home: 'Início' } };
    const result = mergeMessages(undefined, incoming);
    expect(result).toEqual(incoming);
    // Should be a different reference (shallow copy)
    expect(result).not.toBe(incoming);
  });

  it('returns a copy of existing when incoming is undefined', () => {
    const existing = { header: { home: 'Início' } };
    const result = mergeMessages(existing, undefined);
    expect(result).toEqual(existing);
    expect(result).not.toBe(existing);
  });

  it('returns empty object when both are undefined', () => {
    const result = mergeMessages(undefined, undefined);
    expect(result).toEqual({});
  });

  it('merges two flat namespace objects, incoming wins on conflict', () => {
    const existing = {
      header: { home: 'Home', map: 'Map' },
      common: { loading: 'Loading...' },
    };
    const incoming = {
      header: { home: 'Início', search: 'Pesquisar' },
      footer: { title: 'Rodapé' },
    };
    const result = mergeMessages(existing, incoming);

    // incoming header.home wins over existing header.home
    expect(result.header).toEqual({ home: 'Início', map: 'Map', search: 'Pesquisar' });
    // existing common is preserved (not in incoming)
    expect(result.common).toEqual({ loading: 'Loading...' });
    // incoming footer is added
    expect(result.footer).toEqual({ title: 'Rodapé' });
  });

  it('deep-merges nested objects recursively', () => {
    const existing = {
      header: { nav: { home: 'Home', about: 'About' } },
    };
    const incoming = {
      header: { nav: { home: 'Início', contact: 'Contacto' } },
    };
    const result = mergeMessages(existing, incoming);

    expect((result.header as Record<string, unknown>).nav).toEqual({ home: 'Início', about: 'About', contact: 'Contacto' });
  });

  it('replaces non-object values (strings, arrays) without merging', () => {
    const existing = {
      items: ['a', 'b'],
      title: 'Old Title',
    };
    const incoming = {
      items: ['c', 'd'],
      title: 'New Title',
    };
    const result = mergeMessages(existing, incoming);

    expect(result.items).toEqual(['c', 'd']);
    expect(result.title).toBe('New Title');
  });

  it('preserves existing namespaces when incoming does not include them', () => {
    // This is the core race condition scenario:
    // Page A loads { header, common, home } then navigates to Page B
    // which only provides { header, intelligt }. The common and home
    // namespaces must NOT be lost.
    const existing = {
      header: { home: 'Início', map: 'Mapa' },
      common: { loading: 'A carregar...' },
      home: { title: 'PoInT' },
    };
    const incoming = {
      header: { home: 'Início', map: 'Mapa' },
      intelligt: { fullName: 'InteliGT' },
    };
    const result = mergeMessages(existing, incoming);

    expect(result.common).toEqual({ loading: 'A carregar...' });
    expect(result.home).toEqual({ title: 'PoInT' });
    expect(result.intelligt).toEqual({ fullName: 'InteliGT' });
    expect(result.header).toEqual({ home: 'Início', map: 'Mapa' });
  });

  it('handles the flash-of-keys scenario: empty incoming should not wipe existing', () => {
    // Simulates the race condition: after cache flush, getServerSideProps
    // may temporarily return empty/undefined messages. The accumulated
    // messages must be preserved.
    const existing = {
      header: { home: 'Início' },
      common: { loading: 'A carregar...' },
    };

    // When incoming is empty object, merge should preserve existing
    const result = mergeMessages(existing, {});
    expect(result).toEqual(existing);
  });

  it('does not mutate existing or incoming objects', () => {
    const existing = { header: { home: 'Home' } };
    const incoming = { header: { search: 'Pesquisar' } };
    const existingBefore = JSON.stringify(existing);
    const incomingBefore = JSON.stringify(incoming);

    mergeMessages(existing, incoming);

    expect(JSON.stringify(existing)).toBe(existingBefore);
    expect(JSON.stringify(incoming)).toBe(incomingBefore);
  });
});