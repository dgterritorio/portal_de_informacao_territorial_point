// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { CrawlerResults } from './CrawlerResults';
import type { CrawlerSearchResult } from '@/lib/crawlerSearchApi';

afterEach(cleanup);

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      externalSource: 'Fonte externa',
      searching: 'A pesquisar...',
      crawlerResults: 'Resultados Web',
      seeMoreResults: 'Ver mais resultados',
    };
    return map[key] ?? key;
  },
}));

const makeResult = (overrides: Partial<CrawlerSearchResult> = {}): CrawlerSearchResult => ({
  url: 'https://example.com/page',
  title: 'Example Page',
  chunk: 'This is a sample chunk of text from the page.',
  score: 0.95,
  is_external: false,
  ...overrides,
});

describe('CrawlerResults', () => {
  it('renders nothing when results are empty', () => {
    const { container } = render(<CrawlerResults results={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders loading state with light-theme spinner', () => {
    const { container } = render(<CrawlerResults results={[]} isLoading />);

    const spinner = container.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
    expect(spinner?.className).toContain('border-gray-400');
    expect(spinner?.className).not.toContain('border-white');

    expect(screen.getByText('A pesquisar...')).toBeInTheDocument();
  });

  it('renders results with light-theme text classes', () => {
    const results = [makeResult()];
    render(<CrawlerResults results={results} />);

    const title = screen.getByText('Example Page');
    expect(title.className).toContain('text-gray-900');
    expect(title.className).not.toContain('text-white');

    // hostname appears in both group header <span> and result <p> — target the <p>
    const hostParagraphs = screen.getAllByText('example.com');
    const hostP = hostParagraphs.find((el) => el.tagName === 'P');
    expect(hostP?.className).toContain('text-gray-500');
  });

  it('renders external source badge with light-theme classes', () => {
    const results = [makeResult({ is_external: true })];
    render(<CrawlerResults results={results} />);

    const badge = screen.getByText('Fonte externa');
    expect(badge.className).toContain('bg-gray-200');
    expect(badge.className).toContain('text-gray-600');
    expect(badge.className).not.toContain('bg-white/10');
  });

  it('renders header with light-theme border and text', () => {
    const results = [makeResult()];
    const { container } = render(<CrawlerResults results={results} />);

    const headerText = screen.getByText('Resultados Web');
    expect(headerText.className).toContain('text-gray-500');
    expect(headerText.className).not.toContain('text-white/85');
  });

  it('groups results by hostname', () => {
    const results = [
      makeResult({ url: 'https://example.com/a', title: 'Page A' }),
      makeResult({ url: 'https://example.com/b', title: 'Page B' }),
      makeResult({ url: 'https://other.com/c', title: 'Page C' }),
    ];
    render(<CrawlerResults results={results} />);

    // Two host groups — hostname appears in both group header <span> and result <p>
    const exampleComElements = screen.getAllByText('example.com');
    const otherComElements = screen.getAllByText('other.com');
    expect(exampleComElements.length).toBeGreaterThanOrEqual(2);
    expect(otherComElements.length).toBeGreaterThanOrEqual(1);

    // Count badges
    expect(screen.getByText('(2)')).toBeInTheDocument();
    expect(screen.getByText('(1)')).toBeInTheDocument();
  });

  it('renders host group header with light-theme classes', () => {
    const results = [makeResult()];
    render(<CrawlerResults results={results} />);

    // hostname appears in both group header <span> and result <p> — target the <span>
    const hostLabels = screen.getAllByText('example.com');
    const hostSpan = hostLabels.find((el) => el.tagName === 'SPAN');
    expect(hostSpan?.className).toContain('text-gray-800');
    expect(hostSpan?.className).not.toContain('text-white/90');
  });

  it('renders "see more" button with light-theme classes', () => {
    const results = [makeResult()];
    const onSeeMore = vi.fn();
    render(<CrawlerResults results={results} onSeeMore={onSeeMore} />);

    const button = screen.getByRole('button', { name: /Ver mais resultados/i });
    expect(button.className).toContain('text-gray-600');
    expect(button.className).toContain('hover:text-gray-900');
    expect(button.className).toContain('hover:bg-gray-100');
    expect(button.className).not.toContain('text-white/90');
  });

  it('calls onSeeMore when button is clicked', () => {
    const results = [makeResult()];
    const onSeeMore = vi.fn();
    render(<CrawlerResults results={results} onSeeMore={onSeeMore} />);

    fireEvent.click(screen.getByRole('button', { name: /Ver mais resultados/i }));
    expect(onSeeMore).toHaveBeenCalledOnce();
  });

  it('shows loading state in see-more button when isLoadingMore', () => {
    const results = [makeResult()];
    render(
      <CrawlerResults
        results={results}
        onSeeMore={() => {}}
        isLoadingMore
      />,
    );

    expect(screen.getByText('A pesquisar...')).toBeInTheDocument();
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
  });

  it('hides see-more button when isExpanded is true', () => {
    const results = [makeResult()];
    render(
      <CrawlerResults
        results={results}
        onSeeMore={() => {}}
        isExpanded
      />,
    );

    expect(screen.queryByRole('button', { name: /Ver mais resultados/i })).not.toBeInTheDocument();
  });

  it('deduplicates results by URL', () => {
    const results = [
      makeResult({ url: 'https://example.com/a', title: 'First' }),
      makeResult({ url: 'https://example.com/a', title: 'Duplicate' }),
    ];
    render(<CrawlerResults results={results} />);

    // Only the first should appear
    expect(screen.getByText('First')).toBeInTheDocument();
    expect(screen.queryByText('Duplicate')).not.toBeInTheDocument();
  });

  it('truncates long chunks', () => {
    const longChunk = 'A'.repeat(300);
    const results = [makeResult({ chunk: longChunk })];
    render(<CrawlerResults results={results} />);

    const excerpt = screen.getByText(new RegExp('^A{180}…$'));
    expect(excerpt).toBeInTheDocument();
  });

  it('uses URL hostname as title fallback', () => {
    const results = [makeResult({ title: '', url: 'https://no-title.com/page' })];
    render(<CrawlerResults results={results} />);

    // hostname appears in group header <span>, <h3> (fallback title), and <p> (host display)
    const elements = screen.getAllByText('no-title.com');
    expect(elements.length).toBeGreaterThanOrEqual(2);
  });

  it('renders result links with correct href and target', () => {
    const results = [makeResult()];
    render(<CrawlerResults results={results} />);

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', 'https://example.com/page');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
