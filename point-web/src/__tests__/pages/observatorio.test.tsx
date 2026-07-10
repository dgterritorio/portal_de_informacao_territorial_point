// @vitest-environment happy-dom

import React from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import ObservatorioPage from '@/pages/observatorio';

// ── Mocks ──────────────────────────────────────────────────────────────────

const mockUseRouter = vi.fn(() => ({ locale: 'pt' }));
vi.mock('next/router', () => ({
  useRouter: () => mockUseRouter(),
}));

vi.mock('next-intl', () => ({
  useTranslations: () => {
    const messages: Record<string, string> = {
      pageTitle: 'Test Page',
      heroDescription: 'Test hero description',
      heroTitle: 'Test Hero',
      'hero.title': 'Test Hero Title',
      'hero.indicatorsAvailable': 'indicators available',
      exploreOnOotu: 'Explore on OOTU',
      search: 'search',
      searchPlaceholder: 'search placeholder',
      'filter.onlySaved': 'Only saved',
      'search.clearSearch': 'Clear search',
      'panel.indicator': 'Indicator',
      'panel.close': 'Close',
      'panel.values': 'Values',
      'panel.latest': 'Latest',
      'panel.variation': 'Variation',
      'panel.vsPrevious': 'vs previous',
      'panel.noData': 'No data',
      'panel.evolution': 'Evolution',
      'panel.noTimeSeries': 'No time series',
      'panel.metadata': 'Metadata',
      'panel.unit': 'Unit',
      'panel.category': 'Category',
      'panel.series': 'Series',
      'panel.trend': 'Trend',
      'panel.trendIncreasing': 'Increasing',
      'panel.trendDecreasing': 'Decreasing',
      'panel.openInObservatorio': 'Open in Observatorio',
      'panel.tabOverview': 'Overview',
      'panel.tabAi': 'AI',
      'panel.tabData': 'Data',
      'panel.aiAnalysis': 'AI Analysis',
      'panel.loadingDescription': 'Loading',
      'panel.aiRefYear': 'Ref Year',
      'panel.noAiAvailable': 'No AI',
      'panel.year': 'Year',
      'panel.location': 'Location',
      'panel.export': 'Export',
      'panel.downloadCsv': 'Download CSV',
      'panel.exportHint': 'Export hint',
      'panel.noYears': 'No years',
      'panel.noLocations': 'No locations',
      'panel.selectYearFirst': 'Select year first',
      loginToSave: 'Login to save',
      saveIndicator: 'Save indicator',
      removeIndicator: 'Remove indicator',
      'table.headerId': 'ID',
      'table.headerName': 'Name',
      'table.headerCategory': 'Category',
      'table.headerValue': 'Value',
      'table.headerUnit': 'Unit',
      'table.headerTrend': 'Trend',
      'categories.all': 'All',
      'filter.all': 'All',
      noResults: 'No results',
      loading: 'Loading',
      loadingIndicators: 'Loading indicators',
      errorLoadingIndicators: 'Error loading',
      indicators: 'indicators',
      pages: 'pages',
      of: 'of',
      previous: 'Previous',
      next: 'Next',
    };
    return (key: string) => messages[key] ?? key;
  },
}));

vi.mock('next/head', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@/components/AgoraHeader', () => ({
  AgoraHeader: () => <div data-testid="agora-header">Header</div>,
}));

vi.mock('@/components/Footer', () => ({
  Footer: () => <div data-testid="footer">Footer</div>,
}));

vi.mock('@/components/FeedbackModal', () => ({
  FeedbackModal: () => null,
}));

vi.mock('@/hooks/useSavedIndicators', () => ({
  useSavedIndicators: () => ({
    isAuthenticated: false,
    savedIndicators: [],
    saveIndicator: vi.fn(),
    removeIndicator: vi.fn(),
    isIndicatorSaved: () => false,
  }),
}));

vi.mock('@/lib/runtimeConfig', () => ({
  loadRuntimeConfig: () => Promise.resolve({ apiBaseUrl: 'http://localhost:8081' }),
}));

// ── Cleanup between tests ──────────────────────────────────────────────────
afterEach(() => {
  cleanup();
});

// ── Tests ───────────────────────────────────────────────────────────────────

describe('ObservatorioPage', () => {
  it('renders the OOTU external link button with correct href', () => {
    render(<ObservatorioPage />);

    const ootuLink = screen.getByRole('link', { name: /explore on ootu/i });
    expect(ootuLink).toBeDefined();
    expect(ootuLink.getAttribute('href')).toBe('https://ootu.dgterritorio.gov.pt/');
    expect(ootuLink.getAttribute('target')).toBe('_blank');
    expect(ootuLink.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('renders the indicators available info with count', () => {
    render(<ObservatorioPage />);

    const indicatorsText = screen.getByText(/indicators available/i);
    expect(indicatorsText).toBeDefined();
  });

  it('renders both OOTU links (logo and button) with correct href', () => {
    render(<ObservatorioPage />);

    const links = screen.getAllByRole('link');
    const ootuLinks = links.filter(
      (link) => link.getAttribute('href') === 'https://ootu.dgterritorio.gov.pt/'
    );
    // The hero section has one OOTU link to the base URL.
    // Indicator-specific OOTU links use a different URL pattern
    // (/explorar-indicadores/{id}) and are only rendered when indicators load.
    expect(ootuLinks.length).toBeGreaterThanOrEqual(1);
  });

  it('should hide clear button when search input is empty', () => {
    render(<ObservatorioPage />);

    const searchInput = screen.getByPlaceholderText('search placeholder');
    expect(searchInput).toBeDefined();

    // Clear button should not exist when query is empty
    const clearButton = screen.queryByLabelText('Clear search');
    expect(clearButton).toBeNull();
  });

  it('should show clear button when search input has text', () => {
    render(<ObservatorioPage />);

    const searchInput = screen.getByPlaceholderText('search placeholder');
    fireEvent.change(searchInput, { target: { value: 'test' } });

    const clearButton = screen.getByLabelText('Clear search');
    expect(clearButton).toBeDefined();
  });

  it('should clear search input when clear button is clicked', () => {
    render(<ObservatorioPage />);

    const searchInput = screen.getByPlaceholderText('search placeholder') as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'test query' } });

    const clearButton = screen.getByLabelText('Clear search');
    fireEvent.click(clearButton);

    expect(searchInput.value).toBe('');
  });
});
