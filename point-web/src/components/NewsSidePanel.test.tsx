// @vitest-environment happy-dom
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { NewsSidePanel } from './NewsSidePanel';
import type { NewsItem } from './NewsWidget';

const ITEMS: NewsItem[] = [
  {
    id: '1',
    title: 'Article One',
    summary: 'Summary One',
    date: '2026-05-01',
    imageUrl: 'http://example.com/1.jpg',
  },
  {
    id: '2',
    title: 'Article Two',
    summary: 'Summary Two',
    date: '2026-05-02',
  },
];

describe('NewsSidePanel', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders nothing when items is empty', () => {
    const { container } = render(
      <NewsSidePanel items={[]} apiBaseUrl="" onSelect={vi.fn()} />,
    );
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('renders one button per item', () => {
    render(<NewsSidePanel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('renders article titles', () => {
    render(<NewsSidePanel items={ITEMS} apiBaseUrl="" onSelect={vi.fn()} />);
    expect(screen.getByText('Article One')).toBeDefined();
    expect(screen.getByText('Article Two')).toBeDefined();
  });

  it('renders img with correct src when imageUrl is present', () => {
    render(<NewsSidePanel items={[ITEMS[0]]} apiBaseUrl="" onSelect={vi.fn()} />);
    const img = screen.getByAltText('Article One') as HTMLImageElement;
    expect(img.src).toBe('http://example.com/1.jpg');
  });

  it('renders no img when imageUrl is absent', () => {
    render(<NewsSidePanel items={[ITEMS[1]]} apiBaseUrl="" onSelect={vi.fn()} />);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('calls onSelect with the correct item when a card is clicked', async () => {
    const onSelect = vi.fn();
    render(<NewsSidePanel items={ITEMS} apiBaseUrl="" onSelect={onSelect} />);
    await userEvent.click(screen.getAllByRole('button')[0]);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(ITEMS[0]);
  });
});
