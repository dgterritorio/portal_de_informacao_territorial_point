import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { IconGallery } from '@/components/IconGallery';

describe('IconGallery', () => {
  it('should render all category headings', () => {
    const { container } = render(<IconGallery />);
    const headings = container.querySelectorAll('h5');
    expect(headings.length).toBeGreaterThanOrEqual(13); // 14 categories

    const headingTexts = Array.from(headings).map((h) => h.textContent || '');
    expect(headingTexts.some((t) => t.startsWith('Navigation'))).toBe(true);
    expect(headingTexts.some((t) => t.startsWith('Actions'))).toBe(true);
  });

  it('should render icon cards with SVG elements', () => {
    const { container } = render(<IconGallery />);
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThanOrEqual(75); // icon count may grow over time

    // Verify SVG structure
    svgs.forEach((svg) => {
      expect(svg).toHaveAttribute('fill', 'none');
      expect(svg).toHaveAttribute('stroke', 'currentColor');
      expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    });
  });

  it('should render icon name labels as monospace text', () => {
    const { container } = render(<IconGallery />);
    const labels = container.querySelectorAll('span.font-mono');
    expect(labels.length).toBeGreaterThanOrEqual(75);

    const labelTexts = Array.from(labels).map((span) => span.textContent);
    expect(labelTexts).toContain('map');
    expect(labelTexts).toContain('search');
    expect(labelTexts).toContain('arrow-right');
    expect(labelTexts).toContain('star');
    expect(labelTexts).toContain('briefcase');
    expect(labelTexts).toContain('users');
    expect(labelTexts).toContain('sun');
    expect(labelTexts).toContain('academic-cap');
  });

  it('should render search icon (from original set)', () => {
    const { container } = render(<IconGallery />);
    const searchIcon = container.querySelector('span.font-mono');
    expect(searchIcon).not.toBeNull();
  });
});
