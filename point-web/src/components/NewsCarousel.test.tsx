// @vitest-environment happy-dom
import React from 'react';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NewsCarousel } from './NewsCarousel';
import type { NewsItem } from './NewsWidget';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

const ITEMS: NewsItem[] = [
  { id: '1', title: 'Article One',   summary: 'Summary 1', date: '2026-05-01' },
  { id: '2', title: 'Article Two',   summary: 'Summary 2', date: '2026-05-02' },
  { id: '3', title: 'Article Three', summary: 'Summary 3', date: '2026-05-03' },
  { id: '4', title: 'Article Four',  summary: 'Summary 4', date: '2026-05-04' },
  { id: '5', title: 'Article Five',  summary: 'Summary 5', date: '2026-05-05' },
];

describe('NewsCarousel — render', () => {
  afterEach(() => { cleanup(); });

  it('renders the first slide initially', () => {
    render(<NewsCarousel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    expect(screen.getByText('Article One')).toBeDefined();
  });

  it('has region role with aria-label', () => {
    render(<NewsCarousel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    expect(screen.getByRole('region', { name: 'carousel' })).toBeDefined();
  });

  it('renders prev and next buttons', () => {
    render(<NewsCarousel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    expect(screen.getByLabelText('prev')).toBeDefined();
    expect(screen.getByLabelText('next')).toBeDefined();
  });
});

describe('NewsCarousel — navigation', () => {
  afterEach(() => { cleanup(); });

  it('advances to slide 2 when next is clicked', () => {
    render(<NewsCarousel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    fireEvent.click(screen.getByLabelText('next'));
    expect(screen.getByText('Article Two')).toBeDefined();
  });

  it('wraps to last slide when prev is clicked from slide 0', () => {
    render(<NewsCarousel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    fireEvent.click(screen.getByLabelText('prev'));
    expect(screen.getByText('Article Five')).toBeDefined();
  });

  it('advances with ArrowRight key on the region', () => {
    render(<NewsCarousel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    fireEvent.keyDown(screen.getByRole('region'), { key: 'ArrowRight' });
    expect(screen.getByText('Article Two')).toBeDefined();
  });

  it('retreats with ArrowLeft key on the region', () => {
    render(<NewsCarousel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    fireEvent.keyDown(screen.getByRole('region'), { key: 'ArrowLeft' });
    expect(screen.getByText('Article Five')).toBeDefined();
  });

  it('calls onSelect with the active item when the slide area is clicked', () => {
    const onSelect = vi.fn();
    render(<NewsCarousel items={ITEMS} apiBaseUrl="" onSelect={onSelect} />);
    // The slide button contains the article title text
    const slideBtn = screen.getByText('Article One').closest('button[data-slide]')!;
    fireEvent.click(slideBtn);
    expect(onSelect).toHaveBeenCalledWith(ITEMS[0]);
  });
});

describe('NewsCarousel — auto-advance', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); cleanup(); });

  it('advances to slide 2 after 7 seconds', () => {
    render(<NewsCarousel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    act(() => { vi.advanceTimersByTime(7500); });
    expect(screen.getByText('Article Two')).toBeDefined();
  });

  it('does not advance while paused on hover', () => {
    render(<NewsCarousel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    fireEvent.mouseEnter(screen.getByRole('region'));
    act(() => { vi.advanceTimersByTime(7500); });
    expect(screen.getByText('Article One')).toBeDefined();
  });

  it('resumes auto-advance after mouse leaves', () => {
    render(<NewsCarousel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    fireEvent.mouseEnter(screen.getByRole('region'));
    act(() => { vi.advanceTimersByTime(7500); });
    fireEvent.mouseLeave(screen.getByRole('region'));
    act(() => { vi.advanceTimersByTime(7500); });
    expect(screen.getByText('Article Two')).toBeDefined();
  });
});
