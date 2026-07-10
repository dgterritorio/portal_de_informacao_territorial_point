// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { SuggestPanel } from './SuggestPanel';
import type { RichCatalogEntry } from '@/lib/catalogApi';

afterEach(cleanup);

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      'suggest.recommendedResults': 'Resultados recomendados',
      'suggest.platformsAndServices': 'Plataformas e serviços',
      'suggest.frequentQuestions': 'Perguntas frequentes',
      'suggest.noSuggestions': 'Sem sugestões',
      'suggest.viewAllResults': 'Ver todos os resultados',
      'suggest.searchDgtSites': 'Pesquisar sites DGT',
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

describe('SuggestPanel', () => {
  // A minimal entry so that hasAnyResults is true and the three-column
  // layout (rather than the "no results" view) is rendered.
  const placeholderEntry = createEntry({ id: 999, titulo: 'Placeholder' });

  const defaultProps = {
    suggestColumns: {
      recommended: [placeholderEntry] as RichCatalogEntry[],
      platforms: [] as RichCatalogEntry[],
      questions: [] as RichCatalogEntry[],
    },
    onExpandResults: vi.fn(),
    onExpandResultsWeb: vi.fn(),
    onSelectEntry: vi.fn(),
    searchQuery: '',
  };

  it('renders container with light-theme background classes', () => {
    const { container } = render(<SuggestPanel {...defaultProps} />);

    const panel = container.querySelector('[role="listbox"]');
    expect(panel?.className).toContain('bg-white');
    expect(panel?.className).toContain('border-gray-200');
    expect(panel?.className).toContain('shadow-xl');
    expect(panel?.className).not.toContain('bg-[#1e1b26]');
    expect(panel?.className).not.toContain('backdrop-blur');
  });

  it('renders three column headers with light-theme text', () => {
    render(<SuggestPanel {...defaultProps} />);

    const recommendedHeader = screen.getByText('Resultados recomendados');
    expect(recommendedHeader.className).toContain('text-gray-400');
    expect(recommendedHeader.className).not.toContain('text-white/60');

    const platformsHeader = screen.getByText('Plataformas e serviços');
    expect(platformsHeader.className).toContain('text-gray-400');

    const questionsHeader = screen.getByText('Perguntas frequentes');
    expect(questionsHeader.className).toContain('text-gray-400');
  });

  it('renders empty state text with light-theme classes', () => {
    render(<SuggestPanel {...defaultProps} />);

    // "Sem sugestões" appears in the platforms and questions columns
    // (recommended has a placeholder entry so it doesn't show this text).
    const emptyTexts = screen.getAllByText('Sem sugestões');
    expect(emptyTexts.length).toBe(2);
    emptyTexts.forEach((text) => {
      expect(text.className).toContain('text-gray-300');
      expect(text.className).not.toContain('text-white/30');
    });
  });

  it('renders suggest items with light-theme text classes', () => {
    const entry = createEntry({ id: 1, titulo: 'SNIG Platform', sigla: 'SNIG' });
    render(
      <SuggestPanel
        {...defaultProps}
        suggestColumns={{
          ...defaultProps.suggestColumns,
          recommended: [entry],
        }}
      />,
    );

    const title = screen.getByText('SNIG Platform');
    expect(title.className).toContain('text-gray-900');
    expect(title.className).not.toContain('text-white');

    const sigla = screen.getByText('(SNIG)');
    expect(sigla.className).toContain('text-gray-400');
    expect(sigla.className).not.toContain('text-white/50');
  });

  it('renders suggest item description with light-theme text', () => {
    const entry = createEntry({ id: 1, titulo: 'Resource', descricaoCurta: 'Description text' });
    render(
      <SuggestPanel
        {...defaultProps}
        suggestColumns={{
          ...defaultProps.suggestColumns,
          recommended: [entry],
        }}
      />,
    );

    const desc = screen.getByText('Description text');
    expect(desc.className).toContain('text-gray-500');
    expect(desc.className).not.toContain('text-white/60');
  });

  it('renders suggest items with light-theme hover class', () => {
    const entry = createEntry({ id: 1, titulo: 'Resource' });
    render(
      <SuggestPanel
        {...defaultProps}
        suggestColumns={{
          ...defaultProps.suggestColumns,
          recommended: [entry],
        }}
      />,
    );

    const button = screen.getByRole('button', { name: /Resource/ });
    expect(button.className).toContain('hover:bg-gray-100');
    expect(button.className).not.toContain('hover:bg-white/10');
  });

  it('renders divider with light-theme border', () => {
    const { container } = render(<SuggestPanel {...defaultProps} />);

    const dividers = container.querySelectorAll('.border-t');
    const divider = Array.from(dividers).find((d) => d.className.includes('border-gray-200'));
    expect(divider).toBeInTheDocument();
  });

  it('renders footer CTAs with light-theme text', () => {
    render(<SuggestPanel {...defaultProps} />);

    const viewAllBtn = screen.getByText(/Ver todos os resultados/);
    expect(viewAllBtn.className).toContain('text-gray-600');
    expect(viewAllBtn.className).toContain('hover:text-gray-900');
    expect(viewAllBtn.className).not.toContain('text-white/80');

    const searchDgtBtn = screen.getByText(/Pesquisar sites DGT/);
    expect(searchDgtBtn.className).toContain('text-gray-600');
    expect(searchDgtBtn.className).toContain('hover:text-gray-900');
  });

  it('calls onExpandResults when "Ver todos os resultados" is clicked', () => {
    const onExpandResults = vi.fn();
    render(<SuggestPanel {...defaultProps} onExpandResults={onExpandResults} />);

    fireEvent.click(screen.getByText(/Ver todos os resultados/));
    expect(onExpandResults).toHaveBeenCalledOnce();
  });

  it('calls onExpandResultsWeb when "Pesquisar sites DGT" is clicked', () => {
    const onExpandResultsWeb = vi.fn();
    render(<SuggestPanel {...defaultProps} onExpandResultsWeb={onExpandResultsWeb} />);

    fireEvent.click(screen.getByText(/Pesquisar sites DGT/));
    expect(onExpandResultsWeb).toHaveBeenCalledOnce();
  });

  it('calls onSelectEntry when a suggest item is clicked', () => {
    const entry = createEntry({ id: 1, titulo: 'Resource' });
    const onSelectEntry = vi.fn();
    render(
      <SuggestPanel
        {...defaultProps}
        onSelectEntry={onSelectEntry}
        suggestColumns={{
          ...defaultProps.suggestColumns,
          recommended: [entry],
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Resource/ }));
    expect(onSelectEntry).toHaveBeenCalledWith(entry);
  });

  it('shows only first 3 entries per column', () => {
    const entries = [
      createEntry({ id: 1, titulo: 'Resource 1' }),
      createEntry({ id: 2, titulo: 'Resource 2' }),
      createEntry({ id: 3, titulo: 'Resource 3' }),
      createEntry({ id: 4, titulo: 'Resource 4' }),
    ];
    render(
      <SuggestPanel
        {...defaultProps}
        suggestColumns={{
          ...defaultProps.suggestColumns,
          recommended: entries,
        }}
      />,
    );

    expect(screen.getByText('Resource 1')).toBeInTheDocument();
    expect(screen.getByText('Resource 2')).toBeInTheDocument();
    expect(screen.getByText('Resource 3')).toBeInTheDocument();
    expect(screen.queryByText('Resource 4')).not.toBeInTheDocument();
  });

  it('prefers question text in questions column', () => {
    const entry = createEntry({
      id: 1,
      titulo: 'Original Title',
      questoesAssociadas: ['How to find maps?', 'Where are the maps?'],
    });
    render(
      <SuggestPanel
        {...defaultProps}
        suggestColumns={{
          ...defaultProps.suggestColumns,
          questions: [entry],
        }}
      />,
    );

    // Should show the first question, not the title
    expect(screen.getByText('How to find maps?')).toBeInTheDocument();
    expect(screen.queryByText('Original Title')).not.toBeInTheDocument();
  });
});
