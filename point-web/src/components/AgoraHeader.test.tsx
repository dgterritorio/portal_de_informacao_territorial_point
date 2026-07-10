// @vitest-environment happy-dom
import React from 'react';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { AgoraHeader } from './AgoraHeader';

// ── Mocks ──────────────────────────────────────────────────────────────

const MOCK_DGT_NAV_ITEMS = [
  {
    title: 'Point',
    url: 'https://point.dgterritorio.gov.pt',
    children: undefined,
  },
  {
    title: 'A DGT',
    url: 'https://www.dgterritorio.gov.pt/a-dgt',
    children: [
      { title: 'Missão', url: 'https://www.dgterritorio.gov.pt/a-dgt/missao' },
      { title: 'Organigrama', url: 'https://www.dgterritorio.gov.pt/a-dgt/organigrama' },
    ],
  },
  {
    title: 'Atividades',
    url: 'https://www.dgterritorio.gov.pt/atividades',
    children: [
      { title: 'Ordenamento', url: 'https://www.dgterritorio.gov.pt/atividades/ordenamento' },
    ],
  },
  { title: 'Loja', url: 'https://loja.dgterritorio.gov.pt', children: undefined },
  { title: 'Contactos', url: 'https://www.dgterritorio.gov.pt/contactos', children: undefined },
];

vi.mock('next/router', () => ({
  useRouter: () => ({
    locale: 'pt',
    pathname: '/',
    events: {
      on: vi.fn(),
      off: vi.fn(),
    },
  }),
}));

vi.mock('next/link', () => ({
  default: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => (
    <a {...props}>{children}</a>
  ),
}));

vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  },
}));

vi.mock('@/hooks/useDgtNavigation', () => ({
  useDgtNavigation: () => ({
    items: MOCK_DGT_NAV_ITEMS,
    isLoading: false,
  }),
}));

vi.mock('./AgoraHeaderPoint', () => ({
  AgoraHeaderPoint: () => <div data-testid="agora-header-point" />,
}));

// ── Helper ──────────────────────────────────────────────────────────────

/** Opens the mobile menu and returns the mobile menu container element. */
function openMobileMenu() {
  const hamburger = screen.getByLabelText('Abrir menu de navegação DGT');
  fireEvent.click(hamburger);
  const menu = document.getElementById('dgt-mobile-menu');
  expect(menu).not.toBeNull();
  return menu!;
}

// ── Tests ───────────────────────────────────────────────────────────────

describe('AgoraHeader', () => {
  afterEach(() => {
    cleanup();
  });

  describe('desktop navigation', () => {
    it('renders the DGT logo image', () => {
      render(<AgoraHeader />);
      const logo = screen.getByAltText('DGT - Direção-Geral do Território');
      expect(logo).toBeDefined();
    });

    it('renders desktop nav with hidden lg:flex class', () => {
      render(<AgoraHeader />);
      const desktopNav = document.querySelector('nav[aria-label="Navegação DGT"]');
      expect(desktopNav).not.toBeNull();
      expect(desktopNav!.className).toContain('hidden');
      expect(desktopNav!.className).toContain('lg:flex');
    });

    it('renders all DGT nav items in desktop nav', () => {
      render(<AgoraHeader />);
      const desktopNav = document.querySelector('nav[aria-label="Navegação DGT"]');
      expect(desktopNav).not.toBeNull();

      expect(within(desktopNav as HTMLElement).getByText('A DGT')).toBeDefined();
      expect(within(desktopNav as HTMLElement).getByText('Atividades')).toBeDefined();
      expect(within(desktopNav as HTMLElement).getByText('Loja')).toBeDefined();
      expect(within(desktopNav as HTMLElement).getByText('Contactos')).toBeDefined();
    });

    it('renders items without children as external links with target blank', () => {
      render(<AgoraHeader />);
      const desktopNav = document.querySelector('nav[aria-label="Navegação DGT"]');
      const lojaLink = within(desktopNav as HTMLElement).getByText('Loja').closest('a');
      expect(lojaLink).not.toBeNull();
      expect(lojaLink!.getAttribute('target')).toBe('_blank');
      expect(lojaLink!.getAttribute('rel')).toBe('noopener noreferrer');
      expect(lojaLink!.getAttribute('href')).toBe('https://loja.dgterritorio.gov.pt');
    });

    it('renders the Point item as an internal link to the home page', () => {
      render(<AgoraHeader />);
      const desktopNav = document.querySelector('nav[aria-label="Navegação DGT"]');
      const pointLink = within(desktopNav as HTMLElement).getByText('Point').closest('a');
      expect(pointLink).not.toBeNull();
      expect(pointLink!.getAttribute('href')).toBe('/');
      expect(pointLink!.getAttribute('target')).toBeNull();
      expect(pointLink!.getAttribute('rel')).toBeNull();
      // Active on the home route, so it should be marked as the current page.
      expect(pointLink!.getAttribute('aria-current')).toBe('page');
    });

    it('renders items with children as buttons with chevron', () => {
      render(<AgoraHeader />);
      const desktopNav = document.querySelector('nav[aria-label="Navegação DGT"]');
      const dgtButton = within(desktopNav as HTMLElement).getByText('A DGT').closest('button');
      expect(dgtButton).not.toBeNull();
      const svg = dgtButton!.querySelector('svg');
      expect(svg).not.toBeNull();
    });
  });

  describe('mobile hamburger', () => {
    it('renders a hamburger button visible only below lg', () => {
      render(<AgoraHeader />);
      const hamburger = screen.getByLabelText('Abrir menu de navegação DGT');
      expect(hamburger).toBeDefined();
      const container = hamburger.closest('div');
      expect(container).not.toBeNull();
      expect(container!.className).toContain('lg:hidden');
    });

    it('has correct aria attributes on hamburger button', () => {
      render(<AgoraHeader />);
      const hamburger = screen.getByLabelText('Abrir menu de navegação DGT');
      expect(hamburger.getAttribute('aria-expanded')).toBe('false');
      expect(hamburger.getAttribute('aria-controls')).toBe('dgt-mobile-menu');
    });

    it('opens mobile menu on hamburger click', () => {
      render(<AgoraHeader />);
      const hamburger = screen.getByLabelText('Abrir menu de navegação DGT');
      fireEvent.click(hamburger);

      const mobileMenu = document.getElementById('dgt-mobile-menu');
      expect(mobileMenu).not.toBeNull();

      expect(screen.getByLabelText('Fechar menu de navegação DGT')).toBeDefined();
      expect(screen.getByLabelText('Fechar menu de navegação DGT').getAttribute('aria-expanded')).toBe('true');
    });

    it('renders all DGT nav items in mobile menu when open', () => {
      render(<AgoraHeader />);
      const menu = openMobileMenu();

      expect(within(menu).getByText('A DGT')).toBeDefined();
      expect(within(menu).getByText('Atividades')).toBeDefined();
      expect(within(menu).getByText('Loja')).toBeDefined();
      expect(within(menu).getByText('Contactos')).toBeDefined();
    });

    it('renders simple links directly in mobile menu', () => {
      render(<AgoraHeader />);
      const menu = openMobileMenu();

      const lojaLink = within(menu).getByText('Loja').closest('a');
      expect(lojaLink).not.toBeNull();
      expect(lojaLink!.getAttribute('href')).toBe('https://loja.dgterritorio.gov.pt');
      expect(lojaLink!.getAttribute('target')).toBe('_blank');
    });

    it('renders the Point item as an internal link in the mobile menu', () => {
      render(<AgoraHeader />);
      const menu = openMobileMenu();

      const pointLink = within(menu).getByText('Point').closest('a');
      expect(pointLink).not.toBeNull();
      expect(pointLink!.getAttribute('href')).toBe('/');
      expect(pointLink!.getAttribute('target')).toBeNull();
    });

    it('expands accordion when parent item is clicked', () => {
      render(<AgoraHeader />);
      const menu = openMobileMenu();

      const dgtButton = within(menu).getByText('A DGT').closest('button');
      expect(dgtButton).not.toBeNull();
      fireEvent.click(dgtButton!);

      expect(within(menu).getByText('Missão')).toBeDefined();
      expect(within(menu).getByText('Organigrama')).toBeDefined();
      expect(dgtButton!.getAttribute('aria-expanded')).toBe('true');
    });

    it('collapses accordion when same parent item is clicked again', () => {
      render(<AgoraHeader />);
      const menu = openMobileMenu();

      const dgtButton = within(menu).getByText('A DGT').closest('button')!;
      fireEvent.click(dgtButton); // expand
      expect(dgtButton.getAttribute('aria-expanded')).toBe('true');

      fireEvent.click(dgtButton); // collapse
      expect(dgtButton.getAttribute('aria-expanded')).toBe('false');
    });

    it('switches accordion when a different parent item is clicked', () => {
      render(<AgoraHeader />);
      const menu = openMobileMenu();

      const dgtButton = within(menu).getByText('A DGT').closest('button')!;
      const atividButton = within(menu).getByText('Atividades').closest('button')!;

      fireEvent.click(dgtButton); // expand A DGT
      expect(dgtButton.getAttribute('aria-expanded')).toBe('true');

      fireEvent.click(atividButton); // expand Atividades (should collapse A DGT)
      expect(dgtButton.getAttribute('aria-expanded')).toBe('false');
      expect(atividButton.getAttribute('aria-expanded')).toBe('true');
    });

    it('child links in mobile menu have correct href and target', () => {
      render(<AgoraHeader />);
      const menu = openMobileMenu();

      const dgtButton = within(menu).getByText('A DGT').closest('button')!;
      fireEvent.click(dgtButton); // expand

      const missaoLink = within(menu).getByText('Missão').closest('a');
      expect(missaoLink).not.toBeNull();
      expect(missaoLink!.getAttribute('href')).toBe('https://www.dgterritorio.gov.pt/a-dgt/missao');
      expect(missaoLink!.getAttribute('target')).toBe('_blank');
    });

    it('closes mobile menu on Escape key', () => {
      render(<AgoraHeader />);
      openMobileMenu();

      expect(document.getElementById('dgt-mobile-menu')).not.toBeNull();

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(document.getElementById('dgt-mobile-menu')).toBeNull();
    });
  });

  describe('skip navigation link', () => {
    it('renders skip navigation link for accessibility', () => {
      render(<AgoraHeader />);
      const skipLink = screen.getByText('Saltar para o conteúdo');
      expect(skipLink).toBeDefined();
      expect(skipLink.getAttribute('href')).toBe('#main-content');
    });
  });

  describe('AgoraHeaderPoint is rendered', () => {
    it('renders the AgoraHeaderPoint component', () => {
      render(<AgoraHeader />);
      expect(screen.getByTestId('agora-header-point')).toBeDefined();
    });
  });
});