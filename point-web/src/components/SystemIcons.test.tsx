// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { getSystemIcon, getAvailableIconKeys } from './SystemIcons';

describe('SystemIcons', () => {
  describe('getSystemIcon()', () => {
    it('should return an SVG element for a valid icon key', () => {
      const { container } = render(<>{getSystemIcon('globe')}</>);
      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveClass('w-14', 'h-14');
    });

    it('should return the default icon for an unknown key', () => {
      const { container: unknownContainer } = render(<>{getSystemIcon('nonexistent-icon')}</>);
      const { container: defaultContainer } = render(<>{getSystemIcon('default')}</>);
      // Both should render SVGs (unknown falls back to default)
      expect(unknownContainer.querySelector('svg')).toBeInTheDocument();
      expect(defaultContainer.querySelector('svg')).toBeInTheDocument();
    });

    it('should return the default icon for null key', () => {
      const { container } = render(<>{getSystemIcon(null)}</>);
      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });

    it('should return the default icon for undefined key', () => {
      const { container } = render(<>{getSystemIcon(undefined)}</>);
      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });
  });

  describe('getAvailableIconKeys()', () => {
    it('should return all registered icon keys', () => {
      const keys = getAvailableIconKeys();
      expect(keys).toContain('globe');
      expect(keys).toContain('database');
      expect(keys).toContain('map');
      expect(keys).toContain('link');
      expect(keys).toContain('search');
      expect(keys).toContain('info');
      expect(keys).toContain('share');
      expect(keys).toContain('document');
      expect(keys).toContain('chart');
      expect(keys).toContain('layers');
      expect(keys).toContain('cog');
      expect(keys).toContain('external-link');
    });

    it('should return a non-empty array', () => {
      const keys = getAvailableIconKeys();
      expect(keys.length).toBeGreaterThan(0);
    });
  });
});