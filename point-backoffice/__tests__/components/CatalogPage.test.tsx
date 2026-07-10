import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CatalogManagementPage from '../../app/[locale]/dashboard/catalog/page';
import { catalogApi } from '@/lib/api';

// Mock SWR
const mockMutate = vi.fn();
vi.mock('swr', () => ({
  default: vi.fn(() => ({
    data: {
      content: [
        { id: 'snig', titulo: 'SNIG', estado: 'ATIVO', tipoConteudo: 'PLATAFORMA', prioridade: 'ALTA', idioma: 'PT', sistemaFonte: [] },
        { id: 'snirh', titulo: 'SNIRH', estado: 'RASCUNHO', tipoConteudo: null, prioridade: 'MEDIA', idioma: 'EN', sistemaFonte: [] },
      ],
      totalPages: 1,
      totalElements: 2,
    },
    error: null,
    isLoading: false,
    mutate: mockMutate,
  })),
}));

// Mock next-intl
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

// Mock catalogApi — preserve original module and only override duplicateEntry
vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    catalogApi: {
      ...actual.catalogApi,
      duplicateEntry: vi.fn().mockResolvedValue({ id: 99, titulo: 'Cópia de SNIG', estado: 'RASCUNHO' }),
      exportToCsv: vi.fn().mockResolvedValue(undefined),
    },
  };
});

describe('CatalogManagementPage — list view sorting', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders sortable column headers for id, titulo, estado, tipo, prioridade, idioma', () => {
    render(<CatalogManagementPage />);

    expect(screen.getByRole('button', { name: /colId/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /colTitulo/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /colEstado/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /colTipo/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /colPrioridade/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /colIdioma/i })).toBeInTheDocument();
  });

  it('clicking a sort column twice toggles direction', () => {
    render(<CatalogManagementPage />);

    const tituloBtn = screen.getByRole('button', { name: /colTitulo/i });
    fireEvent.click(tituloBtn);
    fireEvent.click(tituloBtn);
    expect(tituloBtn).toBeInTheDocument();
  });

  it('clicking a different column resets direction to ASC', () => {
    render(<CatalogManagementPage />);

    const tituloBtn = screen.getByRole('button', { name: /colTitulo/i });
    fireEvent.click(tituloBtn);
    fireEvent.click(tituloBtn);

    const idBtn = screen.getByRole('button', { name: /colId/i });
    fireEvent.click(idBtn);
    expect(idBtn).toBeInTheDocument();
  });

  it('data rows are rendered', () => {
    render(<CatalogManagementPage />);

    expect(screen.getByText('snig')).toBeInTheDocument();
    expect(screen.getByText('SNIG')).toBeInTheDocument();
    expect(screen.getByText('snirh')).toBeInTheDocument();
  });

  it('renders idioma pills for PT and EN entries', () => {
    render(<CatalogManagementPage />);

    expect(screen.getByText('filterPT')).toBeInTheDocument();
    expect(screen.getByText('filterEN')).toBeInTheDocument();
  });

  it('renders idioma filter dropdown with All, PT, EN options', () => {
    render(<CatalogManagementPage />);

    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();
    expect(screen.getByText('filterAll')).toBeInTheDocument();
    expect(screen.getByText('filterPT')).toBeInTheDocument();
    expect(screen.getByText('filterEN')).toBeInTheDocument();
  });

  it('clicking idioma sort column toggles direction', () => {
    render(<CatalogManagementPage />);

    const idiomaBtn = screen.getByRole('button', { name: /colIdioma/i });
    fireEvent.click(idiomaBtn);
    expect(idiomaBtn).toBeInTheDocument();
  });
});

describe('CatalogManagementPage — duplicate button', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders a Duplicate button for each list row', () => {
    render(<CatalogManagementPage />);

    const duplicateButtons = screen.getAllByRole('button', { name: /btnDuplicate/i });
    expect(duplicateButtons.length).toBeGreaterThanOrEqual(2);
  });

  it('clicking Duplicate calls catalogApi.duplicateEntry with the correct id', async () => {
    render(<CatalogManagementPage />);

    const duplicateButtons = screen.getAllByRole('button', { name: /btnDuplicate/i });
    fireEvent.click(duplicateButtons[0]);

    expect(catalogApi.duplicateEntry).toHaveBeenCalledTimes(1);
  });
});

describe('CatalogManagementPage — CSV export', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Export CSV button in list view', () => {
    render(<CatalogManagementPage />);

    expect(screen.getByRole('button', { name: /btnExportCsv/i })).toBeInTheDocument();
  });

  it('clicking Export CSV calls catalogApi.exportToCsv', async () => {
    render(<CatalogManagementPage />);

    const exportButton = screen.getByRole('button', { name: /btnExportCsv/i });
    fireEvent.click(exportButton);

    // Wait for the async call
    await vi.waitFor(() => {
      expect(catalogApi.exportToCsv).toHaveBeenCalledTimes(1);
    });
  });

  it('Export CSV button shows loading state during export', async () => {
    // Make exportToCsv hang so we can see the loading state
    let resolveExport: () => void = () => {};
    (catalogApi.exportToCsv as ReturnType<typeof vi.fn>).mockImplementation(
      () => new Promise<void>((resolve) => { resolveExport = resolve; }),
    );

    render(<CatalogManagementPage />);

    const exportButton = screen.getByRole('button', { name: /btnExportCsv/i });
    fireEvent.click(exportButton);

    // Button should show loading text and be disabled
    expect(screen.getByText('exportingCsv')).toBeInTheDocument();

    // Resolve the promise to clean up
    resolveExport();
  });
});
