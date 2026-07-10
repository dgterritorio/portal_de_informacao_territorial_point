import { describe, it, expect } from 'vitest';
import { isActivePath, navItemClass } from './AgoraHeaderPoint.utils';

describe('isActivePath', () => {
  it('returns true when pathname exactly matches "/" for home path', () => {
    expect(isActivePath('/', '/')).toBe(true);
  });

  it('returns false when pathname is not "/" for home path', () => {
    expect(isActivePath('/mapa', '/')).toBe(false);
  });

  it('returns false when pathname has subpath for home path', () => {
    expect(isActivePath('/mapa/subpath', '/')).toBe(false);
  });

  it('returns true when pathname starts with a non-root path', () => {
    expect(isActivePath('/mapa', '/mapa')).toBe(true);
  });

  it('returns true when pathname has subpath under a non-root path', () => {
    expect(isActivePath('/mapa/subpath', '/mapa')).toBe(true);
  });

  it('returns false when pathname does not start with the path', () => {
    expect(isActivePath('/observatorio', '/mapa')).toBe(false);
  });

  it('returns false when pathname is a different prefix', () => {
    expect(isActivePath('/snig', '/snic')).toBe(false);
  });

  it('handles empty pathname for non-root path', () => {
    expect(isActivePath('', '/mapa')).toBe(false);
  });

  it('handles exact match for non-root path', () => {
    expect(isActivePath('/observatorio', '/observatorio')).toBe(true);
  });
});

describe('navItemClass', () => {
  describe('floating mode (over hero image)', () => {
    it('active item has white text', () => {
      const classes = navItemClass(true, true);
      expect(classes).toContain('text-white');
      expect(classes).not.toContain('drop-shadow');
    });

    it('inactive item has white text with drop shadow', () => {
      const classes = navItemClass(false, true);
      expect(classes).toContain('text-white');
      expect(classes).toContain('drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]');
    });

    it('active item does not have old tab-style classes', () => {
      const classes = navItemClass(true, true);
      expect(classes).not.toContain('bg-white');
      expect(classes).not.toContain('rounded-t-lg');
      expect(classes).not.toContain('border-b-0');
      expect(classes).not.toContain('-mb-px');
    });
  });

  describe('sticky mode (past hero, on gradient background)', () => {
    it('active item has white text', () => {
      const classes = navItemClass(true, false);
      expect(classes).toContain('text-white');
    });

    it('inactive item has white text with white hover', () => {
      const classes = navItemClass(false, false);
      expect(classes).toContain('text-white');
      expect(classes).toContain('hover:text-white');
    });
  });

  describe('base classes (all states)', () => {
    const allCombinations = [
      [true, true],
      [true, false],
      [false, true],
      [false, false],
    ] as const;

    it.each(allCombinations)(
      'navItemClass(%s, %s) always includes layout and typography base classes',
      (active, floating) => {
        const classes = navItemClass(active, floating);
        expect(classes).toContain('flex');
        expect(classes).toContain('items-center');
        expect(classes).toContain('px-2');
        expect(classes).toContain('h-[90px]');
        expect(classes).toContain('text-sm');
        expect(classes).toContain('font-medium');
        expect(classes).toContain('uppercase');
        expect(classes).toContain('tracking-wide');
        expect(classes).toContain('whitespace-nowrap');
        expect(classes).toContain('transition-colors');
        expect(classes).toContain('duration-200');
      }
    );
  });
});
