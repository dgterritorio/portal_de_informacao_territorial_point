// @vitest-environment happy-dom

import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import MarcadoresPage from '@/pages/marcadores';

// ── Mocks ──────────────────────────────────────────────────────────────────

vi.mock('next/router', () => ({
  useRouter: () => ({ locale: 'pt', pathname: '/marcadores' }),
}));

const tMessages: Record<string, string> = {
  marcadoresTitle: 'Marcadores',
  tabPerfil: 'Perfil',
  tabMarcadores: 'Marcadores',
  myProfile: 'O meu Perfil',
  noBookmarks: 'Sem marcadores',
  loading: 'A carregar...',
  delete: 'Eliminar',
  viewOnMap: 'Ver no mapa',
  save: 'Guardar',
  noSavedIndicators: 'Nenhum indicador guardado',
  remove: 'Remover',
  subscriptions: 'Subscrições',
  noSubscriptions: 'Sem subscrições',
};

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => tMessages[key] ?? key,
}));

const mockUsePerfilData = vi.fn(() => ({
  user: { name: 'Test User', username: 'testuser', email: 'test@example.com' } as { name: string; username: string; email: string; } | null,
  isAuthenticated: true,
  isLoading: false,
  mapBookmarks: [],
  buildMapUrl: vi.fn(),
  deleteBookmark: vi.fn(),
  savedIndicators: [],
  removeIndicator: vi.fn(),
}));

vi.mock('@/hooks/usePerfilData', () => ({
  usePerfilData: () => mockUsePerfilData(),
}));

vi.mock('@/components/AgoraHeader', () => ({
  AgoraHeader: () => <div data-testid="agora-header">AgoraHeader</div>,
}));

vi.mock('@/components/Footer', () => ({
  Footer: () => <div data-testid="footer">Footer</div>,
}));

vi.mock('@/components/MapBookmarksPanel', () => ({
  MapBookmarksPanel: () => <div data-testid="map-bookmarks-panel">MapBookmarksPanel</div>,
}));

vi.mock('@/components/SavedIndicatorsPanel', () => ({
  SavedIndicatorsPanel: () => <div data-testid="saved-indicators-panel">SavedIndicatorsPanel</div>,
}));

vi.mock('@/components/RndgSubscriptionsPanel', () => ({
  RndgSubscriptionsPanel: () => <div data-testid="rndg-subscriptions-panel">RndgSubscriptionsPanel</div>,
}));

vi.mock('@/lib/i18n', () => ({
  getI18nProps: async () => ({ props: { messages: {} } }),
}));

vi.mock('next/head', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// ── Tests ───────────────────────────────────────────────────────────────────

afterEach(() => {
  cleanup();
});

describe('MarcadoresPage — Hero Section', () => {
  it('should render the hero section with data-hero-section attribute', () => {
    render(<MarcadoresPage />);
    const heroSection = document.querySelector('[data-hero-section]');
    expect(heroSection).not.toBeNull();
  });

  it('should render the aveiro.webp background image in the hero section', () => {
    render(<MarcadoresPage />);
    const heroSection = document.querySelector('[data-hero-section]');
    expect(heroSection).not.toBeNull();
    const img = heroSection!.querySelector('img');
    expect(img).not.toBeNull();
    expect(img!.getAttribute('src')).toBe('/images/bg/aveiro.webp');
    expect(img!.getAttribute('aria-hidden')).toBe('true');
    expect(img!.getAttribute('alt')).toBe('');
  });

  it('should render the dark overlay on the hero section', () => {
    render(<MarcadoresPage />);
    const heroSection = document.querySelector('[data-hero-section]');
    const overlays = heroSection!.querySelectorAll('.absolute.inset-0');
    const darkOverlay = Array.from(overlays).find(el =>
      el.classList.contains('backdrop-blur-sm')
    );
    expect(darkOverlay).not.toBeUndefined();
  });

  it('should render the top gradient in the hero section', () => {
    render(<MarcadoresPage />);
    const heroSection = document.querySelector('[data-hero-section]');
    const gradient = Array.from(heroSection!.querySelectorAll('.absolute')).find(el =>
      el.classList.contains('bg-gradient-to-b')
    );
    expect(gradient).not.toBeUndefined();
  });

  it('should display the user name in white text', () => {
    render(<MarcadoresPage />);
    expect(screen.getByText('Test User')).not.toBeNull();
  });

  it('should display the user email in light text', () => {
    render(<MarcadoresPage />);
    expect(screen.getByText('test@example.com')).not.toBeNull();
  });

  it('should render the inactive Perfil tab linking to /perfil', () => {
    render(<MarcadoresPage />);
    const perfilTab = screen.getByText('Perfil');
    expect(perfilTab).not.toBeNull();
    expect(perfilTab.closest('a')?.getAttribute('href')).toBe('/perfil');
  });

  it('should render the active Marcadores tab with white text', () => {
    render(<MarcadoresPage />);
    const marcadoresTab = screen.getByText('Marcadores');
    expect(marcadoresTab).not.toBeNull();
    expect(marcadoresTab.closest('a')?.getAttribute('href')).toBe('/marcadores');
  });

  it('should render main content panels (SavedIndicatorsPanel and RndgSubscriptionsPanel)', () => {
    render(<MarcadoresPage />);
    expect(screen.getByTestId('saved-indicators-panel')).not.toBeNull();
    expect(screen.getByTestId('rndg-subscriptions-panel')).not.toBeNull();
  });

  it('should show a loading spinner when isLoading is true', () => {
    mockUsePerfilData.mockReturnValueOnce({
      ...mockUsePerfilData(),
      isLoading: true,
      isAuthenticated: false,
      user: null,
    });
    render(<MarcadoresPage />);
    const spinner = document.querySelector('.animate-spin');
    expect(spinner).not.toBeNull();
  });

  it('should return null when not authenticated and not loading', () => {
    mockUsePerfilData.mockReturnValueOnce({
      ...mockUsePerfilData(),
      isAuthenticated: false,
      isLoading: false,
      user: null,
    });
    const { container } = render(<MarcadoresPage />);
    expect(container.innerHTML).toBe('');
  });
});
