// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ExpandedResultsView } from './ExpandedResultsView';
import type { RichCatalogEntry } from '@/lib/catalogApi';
import type { CrawlerSearchResult } from '@/lib/crawlerSearchApi';

afterEach(cleanup);

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      'expanded.noResultsForCategory': 'Sem resultados para esta categoria',
      'expanded.closeResults': 'Fechar resultados',
      'expanded.howToReadTitle': 'Como ler os resultados',
      'expanded.howToReadText': 'Cada resultado representa um recurso.',
      'expanded.sectionsTitle': 'Secções',
      'expanded.sectionPlataformas': 'Plataformas e serviços.',
      'expanded.sectionApis': 'APIs e webservices.',
      'expanded.sectionWeb': 'Resultados de pesquisa web.',
      'tabs.todos': 'Todos',
      'tabs.plataformas': 'Plataformas',
      'tabs.apis': 'APIs',
      'tabs.web': 'Web',
    };
    return map[key] ?? key;
  },
}));

vi.mock('@/utils/catalogThumbnail', () => ({
  getCatalogThumbnail: () => ({
    src: 'data:image/svg+xml,<svg></svg>',
    badge: 'Plataforma',
    alt: 'Test thumbnail',
  }),
}));

const createEntry = (overrides: Partial<RichCatalogEntry> = {}): RichCatalogEntry => ({
  id: 1,
  titulo: 'Test Resource',
  descricaoCurta: 'A short description.',
  persona: 'ALL',
  estadoEntrada: 'Ativo',
  displayOrder: 0,
  language: 'pt',
  featuredOnHome: false,
  ...overrides,
});

const createCrawlerResult = (overrides: Partial<CrawlerSearchResult> = {}): CrawlerSearchResult => ({
  url: 'https://example.com/page',
  title: 'Example Page',
  chunk: 'Sample chunk text.',
  score: 0.95,
  is_external: false,
  ...overrides,
});

describe('ExpandedResultsView', () => {
  const defaultProps = {
    crawlerResults: [] as CrawlerSearchResult[],
    crawlerExpanded: false,
    crawlerLoadingMore: false,
    activeTab: 'todos',
    tabCounts: { todos: 3, plataformas: 2, apis: 1 },
    filteredResultsByTab: [] as RichCatalogEntry[],
    onTabChange: vi.fn(),
    onSeeMoreCrawler: vi.fn(),
    onClose: vi.fn(),
  };

  it('renders container with light-theme background classes', () => {
    const { container } = render(<ExpandedResultsView {...defaultProps} />);

    const outerDiv = container.firstElementChild;
    expect(outerDiv?.className).toContain('bg-white');
    expect(outerDiv?.className).toContain('border-gray-200');
    expect(outerDiv?.className).toContain('shadow-lg');
    expect(outerDiv?.className).not.toContain('bg-[#1e1b26]');
    expect(outerDiv?.className).not.toContain('backdrop-blur');
  });

  it('renders empty state with light-theme text when no results', () => {
    render(
      <ExpandedResultsView
        {...defaultProps}
        activeTab="plataformas"
        filteredResultsByTab={[]}
      />,
    );

    const emptyText = screen.getByText('Sem resultados para esta categoria');
    expect(emptyText.parentElement?.className).toContain('text-gray-500');
    expect(emptyText.parentElement?.className).not.toContain('text-white/75');
  });

  it('renders catalog result cards when results exist', () => {
    const entries = [createEntry({ id: 1, titulo: 'Resource A' }), createEntry({ id: 2, titulo: 'Resource B' })];
    render(
      <ExpandedResultsView
        {...defaultProps}
        filteredResultsByTab={entries}
      />,
    );

    expect(screen.getByText('Resource A')).toBeInTheDocument();
    expect(screen.getByText('Resource B')).toBeInTheDocument();
  });

  it('renders crawler results when activeTab is web', () => {
    const crawlerResults = [createCrawlerResult()];
    render(
      <ExpandedResultsView
        {...defaultProps}
        activeTab="web"
        crawlerResults={crawlerResults}
        tabCounts={{ ...defaultProps.tabCounts, web: 1 }}
      />,
    );

    expect(screen.getByText('Example Page')).toBeInTheDocument();
  });

  it('renders close button with light-theme classes', () => {
    render(<ExpandedResultsView {...defaultProps} />);

    const closeBtn = screen.getByRole('button', { name: /Fechar resultados/i });
    expect(closeBtn.className).toContain('text-gray-500');
    expect(closeBtn.className).toContain('hover:text-gray-900');
    expect(closeBtn.className).toContain('hover:bg-gray-100');
    expect(closeBtn.className).not.toContain('text-white/80');
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn();
    render(<ExpandedResultsView {...defaultProps} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: /Fechar resultados/i }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders sidebar with light-theme background classes', () => {
    render(<ExpandedResultsView {...defaultProps} />);

    const howToReadBox = screen.getByText('Como ler os resultados').closest('div');
    expect(howToReadBox?.parentElement?.className).toContain('bg-gray-50');
    expect(howToReadBox?.parentElement?.className).toContain('border-gray-200');
    expect(howToReadBox?.parentElement?.className).not.toContain('bg-white/5');
  });

  it('renders sidebar headings with light-theme text', () => {
    render(<ExpandedResultsView {...defaultProps} />);

    const howToReadTitle = screen.getByText('Como ler os resultados');
    expect(howToReadTitle.className).toContain('text-gray-900');
    expect(howToReadTitle.className).not.toContain('text-white');

    const sectionsTitle = screen.getByText('Secções');
    expect(sectionsTitle.className).toContain('text-gray-900');
  });

  it('renders sidebar body text with light-theme text', () => {
    render(<ExpandedResultsView {...defaultProps} />);

    const howToReadText = screen.getByText('Cada resultado representa um recurso.');
    expect(howToReadText.className).toContain('text-gray-700');
    expect(howToReadText.className).not.toContain('text-white');
  });

  it('renders section descriptions with light-theme text', () => {
    render(<ExpandedResultsView {...defaultProps} />);

    const sectionText = screen.getByText('Plataformas e serviços.');
    expect(sectionText.className).toContain('text-gray-700');
  });

  it('calls onTabChange when a tab is clicked', () => {
    const onTabChange = vi.fn();
    render(<ExpandedResultsView {...defaultProps} onTabChange={onTabChange} />);

    fireEvent.click(screen.getByRole('tab', { name: /Plataformas/i }));
    expect(onTabChange).toHaveBeenCalledWith('plataformas');
  });
});
