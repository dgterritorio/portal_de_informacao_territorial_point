// @vitest-environment happy-dom
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { WaveBackground } from './WaveBackground';

describe('WaveBackground', () => {
  afterEach(() => cleanup());

  it('renders an aria-hidden container', () => {
    render(<div style={{ position: 'relative' }}><WaveBackground /></div>);
    const el = document.querySelector('[aria-hidden="true"]');
    expect(el).not.toBeNull();
  });

  it('renders 10 SVG wave paths', () => {
    render(<div style={{ position: 'relative' }}><WaveBackground /></div>);
    const paths = document.querySelectorAll('svg path');
    expect(paths.length).toBe(10);
  });

  it('applies default opacity 0.07 to the SVG', () => {
    render(<div style={{ position: 'relative' }}><WaveBackground /></div>);
    const svg = document.querySelector('svg') as SVGElement;
    expect(svg.style.opacity).toBe('0.07');
  });

  it('applies custom opacity when provided', () => {
    render(<div style={{ position: 'relative' }}><WaveBackground opacity={0.25} /></div>);
    const svg = document.querySelector('svg') as SVGElement;
    expect(svg.style.opacity).toBe('0.25');
  });

  it('uses default bgColor #f8fafc in gradient overlay', () => {
    render(<div style={{ position: 'relative' }}><WaveBackground /></div>);
    const overlay = document.querySelector('[aria-hidden="true"] div') as HTMLElement;
    expect(overlay.style.background).toContain('#f8fafc');
  });

  it('uses custom bgColor when provided', () => {
    render(<div style={{ position: 'relative' }}><WaveBackground bgColor="#ffffff" /></div>);
    const overlay = document.querySelector('[aria-hidden="true"] div') as HTMLElement;
    expect(overlay.style.background).toContain('#ffffff');
  });
});
