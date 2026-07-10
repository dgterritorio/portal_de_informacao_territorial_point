// @vitest-environment happy-dom

import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import AjudaPage from '@/pages/ajuda';

// ── Mocks ──────────────────────────────────────────────────────────────────

vi.mock('next/router', () => ({
  useRouter: () => ({ locale: 'pt' }),
}));

vi.mock('next-intl', () => ({
  useTranslations: () => {
    const messages: Record<string, string> = {
      pageTitle: 'PoInT | Ajuda',
      pageDescription: 'Descrição de teste',
      title: 'Como podemos ajudar?',
      subtitle: 'Subtítulo de teste',
      contactTitle: 'Precisa de mais ajuda?',
      contactDescription: 'Descrição de contacto',
      contactLink: 'Contactar Suporte',
      contactUrl: 'https://www.dgterritorio.gov.pt/contacts',
      'sections.mapa.title': 'Mapa Interativo',
      'sections.mapa.items.search.title': 'Como pesquisar no mapa',
      'sections.mapa.items.search.content': '<strong>Conteúdo</strong> de pesquisa',
      'sections.mapa.items.filter.title': 'Como filtrar camadas',
      'sections.mapa.items.filter.content': 'Conteúdo de filtro',
      'sections.mapa.items.save.title': 'Como guardar localizações',
      'sections.mapa.items.save.content': 'Conteúdo de guardar',
      'sections.mapa.items.navigate.title': 'Como navegar no mapa',
      'sections.mapa.items.navigate.content': 'Conteúdo de navegação',
    };
    return (key: string) => messages[key] ?? key;
  },
}));

vi.mock('@/components/AgoraHeader', () => ({
  AgoraHeader: () => <div data-testid="agora-header">Header</div>,
}));

vi.mock('@/components/Footer', () => ({
  Footer: () => <div data-testid="footer">Footer</div>,
}));

vi.mock('@/components/PageHero', () => ({
  PageHero: ({ title, subtitle }: { title: string; subtitle: string }) => (
    <div data-testid="page-hero">
      <span data-testid="hero-title">{title}</span>
      <span data-testid="hero-subtitle">{subtitle}</span>
    </div>
  ),
}));

vi.mock('@/components/IconRenderer', () => ({
  IconRenderer: ({ name }: { name: string }) => (
    <span data-testid="icon-renderer">{name}</span>
  ),
}));

vi.mock('@/components/WaveBackground', () => ({
  WaveBackground: () => <div data-testid="wave-background" />,
}));

// ── Cleanup between tests ──────────────────────────────────────────────────

afterEach(() => {
  cleanup();
});

// ── Tests ──────────────────────────────────────────────────────────────────

describe('AjudaPage', () => {
  it('renders header and footer', () => {
    render(<AjudaPage />);
    expect(screen.getByTestId('agora-header')).toBeInTheDocument();
    expect(screen.getByTestId('footer')).toBeInTheDocument();
  });

  it('renders hero with i18n title and subtitle', () => {
    render(<AjudaPage />);
    expect(screen.getByTestId('hero-title').textContent).toBe('Como podemos ajudar?');
    expect(screen.getByTestId('hero-subtitle').textContent).toBe('Subtítulo de teste');
  });

  it('renders all 8 section toggle buttons', () => {
    render(<AjudaPage />);
    const icons = screen.getAllByTestId('icon-renderer');
    expect(icons.length).toBe(8);
  });

  it('renders mapa section title from i18n', () => {
    render(<AjudaPage />);
    expect(screen.getByText('Mapa Interativo')).toBeInTheDocument();
  });

  it('opens mapa section by default and shows item titles', () => {
    render(<AjudaPage />);
    expect(screen.getByText('Como pesquisar no mapa')).toBeInTheDocument();
    expect(screen.getByText('Como filtrar camadas')).toBeInTheDocument();
  });

  it('expands an item to show its content on click', () => {
    render(<AjudaPage />);
    const itemBtn = screen.getByText('Como pesquisar no mapa').closest('button')!;
    fireEvent.click(itemBtn);
    const content = document.querySelector('.prose');
    expect(content).toBeTruthy();
  });

  it('renders contact block with i18n text', () => {
    render(<AjudaPage />);
    expect(screen.getByText('Precisa de mais ajuda?')).toBeInTheDocument();
    expect(screen.getByText('Descrição de contacto')).toBeInTheDocument();
    expect(screen.getByText('Contactar Suporte')).toBeInTheDocument();
  });

  it('contact link uses contactUrl from i18n', () => {
    render(<AjudaPage />);
    const link = screen.getByText('Contactar Suporte').closest('a');
    expect(link?.getAttribute('href')).toBe('https://www.dgterritorio.gov.pt/contacts');
  });
});
