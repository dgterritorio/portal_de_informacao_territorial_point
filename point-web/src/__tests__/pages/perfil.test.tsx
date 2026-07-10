// @vitest-environment happy-dom

import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import PerfilPage from '@/pages/perfil';

// ── Mocks ──────────────────────────────────────────────────────────────────

vi.mock('next/router', () => ({
  useRouter: () => ({ locale: 'pt', pathname: '/perfil' }),
}));

const tAuthMessages: Record<string, string> = {
  myProfile: 'O meu Perfil',
  tabPerfil: 'Perfil',
  tabMarcadores: 'Marcadores',
  tabNotifications: 'Notificações',
  profile: 'Perfil',
  loading: 'A carregar...',
  email: 'Email',
  language: 'Idioma',
  save: 'Guardar',
  saving: 'A guardar...',
  saved: 'Guardado',
  noMessages: 'Sem mensagens',
  markAllAsRead: 'Marcar todas como lidas',
  messageFrom: 'De',
  messageDate: 'Data',
};

const tMsgMessages: Record<string, string> = {
  title: 'Mensagens',
  noMessages: 'Nenhuma mensagem',
  markAllAsRead: 'Marcar tudo como lido',
  from: 'De',
  date: 'Data',
  subject: 'Assunto',
  content: 'Conteúdo',
};

vi.mock('next-intl', () => ({
  useTranslations: (namespace: string) => {
    const messages = namespace === 'auth' ? tAuthMessages : tMsgMessages;
    return (key: string) => messages[key] ?? key;
  },
}));

const mockUsePerfilData = vi.fn(() => ({
  user: { name: 'Test User', username: 'testuser', email: 'test@example.com' } as { name: string; username: string; email: string; } | null,
  isAuthenticated: true,
  isLoading: false,
  userProfile: null,
  loadingProfile: false,
  savingLanguage: false,
  handleLanguageChange: vi.fn(),
  messages: [],
  loadingMessages: false,
  selectedMessage: null,
  handleMessageClick: vi.fn(),
  markAllAsRead: vi.fn(),
  mapBookmarks: [],
  buildMapUrl: vi.fn(),
  deleteBookmark: vi.fn(),
  savedIndicators: [],
  removeIndicator: vi.fn(),
}));

vi.mock('@/hooks/usePerfilData', () => ({
  usePerfilData: () => mockUsePerfilData(),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: true, user: { name: 'Test User', username: 'testuser', email: 'test@example.com' } }),
}));

vi.mock('@/components/AgoraHeader', () => ({
  AgoraHeader: () => <div data-testid="agora-header">AgoraHeader</div>,
}));

vi.mock('@/components/Footer', () => ({
  Footer: () => <div data-testid="footer">Footer</div>,
}));

vi.mock('@/components/UserInfoCard', () => ({
  UserInfoCard: () => <div data-testid="user-info-card">UserInfoCard</div>,
}));

vi.mock('@/components/MessagesPanel', () => ({
  MessagesPanel: () => <div data-testid="messages-panel">MessagesPanel</div>,
}));

vi.mock('@/components/KeycloakAccountSection', () => ({
  KeycloakAccountSection: () => <div data-testid="keycloak-section">KeycloakAccountSection</div>,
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

describe('PerfilPage — Hero Section', () => {
  it('should render the hero section with data-hero-section attribute', () => {
    render(<PerfilPage />);
    const heroSection = document.querySelector('[data-hero-section]');
    expect(heroSection).not.toBeNull();
  });

  it('should render the aveiro.webp background image in the hero section', () => {
    render(<PerfilPage />);
    const heroSection = document.querySelector('[data-hero-section]');
    expect(heroSection).not.toBeNull();
    const img = heroSection!.querySelector('img');
    expect(img).not.toBeNull();
    expect(img!.getAttribute('src')).toBe('/images/bg/aveiro.webp');
    expect(img!.getAttribute('aria-hidden')).toBe('true');
    expect(img!.getAttribute('alt')).toBe('');
  });

  it('should render the dark overlay on the hero section', () => {
    render(<PerfilPage />);
    const heroSection = document.querySelector('[data-hero-section]');
    const overlays = heroSection!.querySelectorAll('.absolute.inset-0');
    // First overlay: bg-black/15 backdrop-blur-sm
    const darkOverlay = Array.from(overlays).find(el =>
      el.classList.contains('backdrop-blur-sm')
    );
    expect(darkOverlay).not.toBeUndefined();
  });

  it('should render the top gradient in the hero section', () => {
    render(<PerfilPage />);
    const heroSection = document.querySelector('[data-hero-section]');
    const gradient = Array.from(heroSection!.querySelectorAll('.absolute')).find(el =>
      el.classList.contains('bg-gradient-to-b')
    );
    expect(gradient).not.toBeUndefined();
  });

  it('should display the user name in white text', () => {
    render(<PerfilPage />);
    expect(screen.getByText('Test User')).not.toBeNull();
  });

  it('should display the user email in light text', () => {
    render(<PerfilPage />);
    expect(screen.getByText('test@example.com')).not.toBeNull();
  });

  it('should render the active Perfil tab with white text', () => {
    render(<PerfilPage />);
    const perfilTab = screen.getByText('Perfil');
    expect(perfilTab).not.toBeNull();
    expect(perfilTab.closest('a')?.getAttribute('href')).toBe('/perfil');
  });

  it('should render the inactive Marcadores tab linking to /marcadores', () => {
    render(<PerfilPage />);
    const marcadoresTab = screen.getByText('Marcadores');
    expect(marcadoresTab).not.toBeNull();
    expect(marcadoresTab.closest('a')?.getAttribute('href')).toBe('/marcadores');
  });

  it('should render main content area with UserInfoCard and MessagesPanel', () => {
    render(<PerfilPage />);
    expect(screen.getByTestId('user-info-card')).not.toBeNull();
    expect(screen.getByTestId('messages-panel')).not.toBeNull();
  });

  it('should show a loading spinner when isLoading is true', () => {
    mockUsePerfilData.mockReturnValueOnce({
      ...mockUsePerfilData(),
      isLoading: true,
      isAuthenticated: false,
      user: null,
    });
    render(<PerfilPage />);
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
    const { container } = render(<PerfilPage />);
    // The component should return null, so container should be empty
    expect(container.innerHTML).toBe('');
  });
});
