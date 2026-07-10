// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { CombinedFiltersMenu, FilterBar } from './FilterBar';
import type { CatalogVocabularyDto } from '@/lib/catalogApi';

vi.mock('next-intl', () => ({
  useLocale: () => 'pt',
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      title: 'Filtros',
      selectAll: 'Todos',
      clearAll: 'Limpar',
      tipoConteudo: 'Tipo de conteúdo',
      sistemaFonte: 'Sistema fonte',
      ambitoTerritorial: 'Âmbito territorial',
      temas: 'Temas',
      publicoAlvo: 'Públicos-alvo',
    };
    return map[key] ?? key;
  },
}));

const makeTiposConteudo: CatalogVocabularyDto[] = [
  { vocabularyType: 'TIPO_CONTEUDO', value: 'PLATAFORMA', labelPt: 'Plataforma', labelEn: 'Platform' },
  { vocabularyType: 'TIPO_CONTEUDO', value: 'VISUALIZADOR', labelPt: 'Visualizador', labelEn: 'Viewer' },
];

const makeSistemasFonte: CatalogVocabularyDto[] = [
  { vocabularyType: 'SISTEMAS_FONTE', value: 'DGT', labelPt: 'DGT', labelEn: 'DGT' },
  { vocabularyType: 'SISTEMAS_FONTE', value: 'SNIG', labelPt: 'SNIG', labelEn: 'SNIG' },
];

const makeAmbitos: CatalogVocabularyDto[] = [
  { vocabularyType: 'AMBITO_TERRITORIAL', value: 'NACIONAL', labelPt: 'Nacional', labelEn: 'National' },
];

const makeTemas: CatalogVocabularyDto[] = [
  { vocabularyType: 'TEMAS', value: 'Cartografia', labelPt: 'Cartografia', labelEn: 'Cartography' },
];

const makePublicos: CatalogVocabularyDto[] = [
  { vocabularyType: 'PUBLICOS_ALVO', value: 'Cidadao', labelPt: 'Cidadão', labelEn: 'Citizen' },
];

const defaultProps = {
  selectedTiposConteudo: [] as string[],
  selectedSistemasFonte: [] as string[],
  selectedAmbitosTerritoriais: [] as string[],
  selectedTemas: [] as string[],
  selectedPublicosAlvo: [] as string[],
  tiposConteudoOptions: makeTiposConteudo,
  sistemasFonteOptions: makeSistemasFonte,
  ambitosTerritoriaisOptions: makeAmbitos,
  temasOptions: makeTemas,
  publicosAlvoOptions: makePublicos,
  onTiposConteudoChange: vi.fn(),
  onSistemasFonteChange: vi.fn(),
  onAmbitosTerritoriaisChange: vi.fn(),
  onTemasChange: vi.fn(),
  onPublicosAlvoChange: vi.fn(),
};

describe('CombinedFiltersMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('should render the filter button', () => {
    render(<CombinedFiltersMenu {...defaultProps} />);
    expect(screen.getByRole('button', { name: /Filtros/i })).toBeInTheDocument();
  });

  it('should not show columns initially', () => {
    render(<CombinedFiltersMenu {...defaultProps} />);
    expect(screen.queryByText('Tipo de conteúdo')).not.toBeInTheDocument();
  });

  it('should show all 5 filter columns when opened', () => {
    render(<CombinedFiltersMenu {...defaultProps} />);
    fireEvent.click(screen.getByRole('button', { name: /Filtros/i }));
    expect(screen.getByText('Tipo de conteúdo')).toBeInTheDocument();
    expect(screen.getByText('Sistema fonte')).toBeInTheDocument();
    expect(screen.getByText('Âmbito territorial')).toBeInTheDocument();
    expect(screen.getByText('Temas')).toBeInTheDocument();
    expect(screen.getByText('Públicos-alvo')).toBeInTheDocument();
  });

  it('should show vocabulary options in each column', () => {
    render(<CombinedFiltersMenu {...defaultProps} />);
    fireEvent.click(screen.getByRole('button', { name: /Filtros/i }));
    expect(screen.getByText('Plataforma')).toBeInTheDocument();
    expect(screen.getByText('DGT')).toBeInTheDocument();
    expect(screen.getByText('Nacional')).toBeInTheDocument();
    expect(screen.getByText('Cartografia')).toBeInTheDocument();
    expect(screen.getByText('Cidadão')).toBeInTheDocument();
  });

  it('should show badge with total selected count', () => {
    render(
      <CombinedFiltersMenu
        {...defaultProps}
        selectedTiposConteudo={['PLATAFORMA']}
        selectedSistemasFonte={['DGT']}
      />
    );
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('should not show badge when nothing selected', () => {
    render(<CombinedFiltersMenu {...defaultProps} />);
    expect(screen.queryByText('1')).not.toBeInTheDocument();
  });

  it('should call onTiposConteudoChange when an option is toggled', () => {
    const onTiposConteudoChange = vi.fn();
    render(<CombinedFiltersMenu {...defaultProps} onTiposConteudoChange={onTiposConteudoChange} />);
    fireEvent.click(screen.getByRole('button', { name: /Filtros/i }));
    fireEvent.click(screen.getByText('Plataforma'));
    expect(onTiposConteudoChange).toHaveBeenCalledWith(['PLATAFORMA']);
  });

  it('should deselect when clicking an already-selected option', () => {
    const onTiposConteudoChange = vi.fn();
    render(
      <CombinedFiltersMenu
        {...defaultProps}
        selectedTiposConteudo={['PLATAFORMA']}
        onTiposConteudoChange={onTiposConteudoChange}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Filtros/i }));
    fireEvent.click(screen.getByText('Plataforma'));
    expect(onTiposConteudoChange).toHaveBeenCalledWith([]);
  });

  it('should call all clear handlers when header Clear All is clicked', () => {
    const onTiposConteudoChange = vi.fn();
    const onSistemasFonteChange = vi.fn();
    render(
      <CombinedFiltersMenu
        {...defaultProps}
        selectedTiposConteudo={['PLATAFORMA']}
        onTiposConteudoChange={onTiposConteudoChange}
        onSistemasFonteChange={onSistemasFonteChange}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Filtros/i }));
    const clearButtons = screen.getAllByRole('button', { name: 'Limpar' });
    fireEvent.click(clearButtons[0]);
    expect(onTiposConteudoChange).toHaveBeenCalledWith([]);
    expect(onSistemasFonteChange).toHaveBeenCalledWith([]);
  });
});

describe('CombinedFiltersMenu — pill variant', () => {
  afterEach(() => {
    cleanup();
  });

  it('does not render a trigger button', () => {
    render(
      <CombinedFiltersMenu
        {...defaultProps}
        variant="pill"
        isOpen={false}
        onOpenChange={vi.fn()}
      />
    );
    expect(screen.queryByRole('button', { name: /Filtros/i })).not.toBeInTheDocument();
  });

  it('renders panel in collapsed state when isOpen is false', () => {
    const { container } = render(
      <CombinedFiltersMenu
        {...defaultProps}
        variant="pill"
        isOpen={false}
        onOpenChange={vi.fn()}
      />
    );
    expect(container.firstChild).toHaveClass('filter-pill-panel');
    expect(container.firstChild).not.toHaveClass('filter-pill-panel--open');
  });

  it('renders all 5 filter columns when open', () => {
    render(
      <CombinedFiltersMenu
        {...defaultProps}
        variant="pill"
        isOpen={true}
        onOpenChange={vi.fn()}
      />
    );
    expect(screen.getByText('Tipo de conteúdo')).toBeInTheDocument();
    expect(screen.getByText('Sistema fonte')).toBeInTheDocument();
    expect(screen.getByText('Âmbito territorial')).toBeInTheDocument();
    expect(screen.getByText('Temas')).toBeInTheDocument();
    expect(screen.getByText('Públicos-alvo')).toBeInTheDocument();
  });

  it('shows Clear All in header when filters are active', () => {
    render(
      <CombinedFiltersMenu
        {...defaultProps}
        variant="pill"
        isOpen={true}
        onOpenChange={vi.fn()}
        selectedTiposConteudo={['PLATAFORMA']}
      />
    );
    // Header Limpar + 5 column Limpar buttons
    const clearButtons = screen.getAllByRole('button', { name: 'Limpar' });
    expect(clearButtons.length).toBeGreaterThan(0);
  });
});

describe('FilterBar (re-export)', () => {
  afterEach(() => {
    cleanup();
  });

  it('should render CombinedFiltersMenu', () => {
    render(<FilterBar {...defaultProps} />);
    expect(screen.getByRole('button', { name: /Filtros/i })).toBeInTheDocument();
  });
});
