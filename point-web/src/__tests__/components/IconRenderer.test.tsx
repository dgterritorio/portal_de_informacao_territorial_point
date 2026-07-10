// @vitest-environment happy-dom

import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { IconRenderer } from '@/components/IconRenderer';

describe('IconRenderer', () => {
  it('should render a known icon as an SVG element', () => {
    const { container } = render(<IconRenderer name="search" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('fill', 'none');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
  });

  it('should render the bell icon correctly', () => {
    const { container } = render(<IconRenderer name="bell" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    const path = svg!.querySelector('path');
    expect(path).not.toBeNull();
    expect(path).toHaveAttribute('stroke-linecap', 'round');
    expect(path).toHaveAttribute('stroke-linejoin', 'round');
    expect(path).toHaveAttribute('stroke-width', '2');
  });

  it('should fall back to the map icon when given an unknown name', () => {
    const { container: unknownContainer } = render(<IconRenderer name="nonexistent-icon" />);
    const unknownSvg = unknownContainer.querySelector('svg');
    expect(unknownSvg).not.toBeNull();

    const { container: mapContainer } = render(<IconRenderer name="map" />);
    const mapSvg = mapContainer.querySelector('svg');
    expect(mapSvg).not.toBeNull();

    // Both should render the same SVG path (map icon)
    const unknownPath = unknownSvg!.querySelector('path')?.getAttribute('d');
    const mapPath = mapSvg!.querySelector('path')?.getAttribute('d');
    expect(unknownPath).toBe(mapPath);
  });

  it('should wrap output in a span with the provided className', () => {
    const { container } = render(<IconRenderer name="search" className="text-red-500" />);
    const span = container.querySelector('span');
    expect(span).not.toBeNull();
    expect(span).toHaveClass('text-red-500');
    expect(span!.querySelector('svg')).not.toBeNull();
  });

  it('should not wrap in a span when no className is provided', () => {
    const { container } = render(<IconRenderer name="search" />);
    const span = container.querySelector('span');
    expect(span).toBeNull();
  });

  it('should render a newly added icon from the expanded bank', () => {
    const { container } = render(<IconRenderer name="star" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
  });

  it('should render a hyphenated icon name correctly', () => {
    const { container } = render(<IconRenderer name="arrow-right" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
  });

  it('should render icons from each new category', () => {
    // Commerce
    expect(render(<IconRenderer name="briefcase" />).container.querySelector('svg')).not.toBeNull();
    // Social
    expect(render(<IconRenderer name="users" />).container.querySelector('svg')).not.toBeNull();
    // Transportation
    expect(render(<IconRenderer name="truck" />).container.querySelector('svg')).not.toBeNull();
    // Devices
    expect(render(<IconRenderer name="database" />).container.querySelector('svg')).not.toBeNull();
    // Weather
    expect(render(<IconRenderer name="sun" />).container.querySelector('svg')).not.toBeNull();
    // Education
    expect(render(<IconRenderer name="beaker" />).container.querySelector('svg')).not.toBeNull();
  });
});
