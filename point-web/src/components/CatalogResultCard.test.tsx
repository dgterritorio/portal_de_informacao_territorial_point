// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { CatalogResultCard } from './CatalogResultCard';
import type { RichCatalogEntry } from '@/lib/catalogApi';

afterEach(cleanup);

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      'card.verNoMapa': 'Ver no mapa',
      'card.descarregar': 'Descarregar',
      'card.metadados': 'Metadados',
      'card.apiService': 'API / webservice',
      'card.documentacao': 'Documentação',
      'card.abrirRecurso': 'Abrir recurso',
      'card.recomendadoPeloPoInT': 'Recomendado pelo PoInT',
      'card.useEstRecursoPara': 'Use este recurso para:',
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
  descricaoCurta: 'A short description of the test resource.',
  persona: 'ALL',
  estadoEntrada: 'Ativo',
  displayOrder: 0,
  language: 'pt',
  featuredOnHome: false,
  ...overrides,
});

describe('CatalogResultCard', () => {
  describe('full layout (default)', () => {
    it('renders with light-theme background classes', () => {
      const entry = createEntry();
      const { container } = render(<CatalogResultCard entry={entry} />);

      const card = container.firstElementChild;
      expect(card?.className).toContain('bg-white');
      expect(card?.className).toContain('border-gray-200');
      expect(card?.className).not.toContain('bg-[#1e1b26]');
      expect(card?.className).not.toContain('border-white/10');
    });

    it('renders title with light-theme text class', () => {
      const entry = createEntry();
      render(<CatalogResultCard entry={entry} />);

      const title = screen.getByRole('heading', { name: 'Test Resource' });
      expect(title.className).toContain('text-gray-900');
      expect(title.className).not.toContain('text-white');
    });

    it('renders sigla with light-theme muted text', () => {
      const entry = createEntry({ sigla: 'SNIG' });
      render(<CatalogResultCard entry={entry} />);

      const sigla = screen.getByText('(SNIG)');
      expect(sigla.className).toContain('text-gray-500');
      expect(sigla.className).not.toContain('text-white/75');
    });

    it('renders description with light-theme text', () => {
      const entry = createEntry();
      render(<CatalogResultCard entry={entry} />);

      const desc = screen.getByText('A short description of the test resource.');
      expect(desc.className).toContain('text-gray-700');
      expect(desc.className).not.toContain('text-white/85');
    });

    it('renders recommended banner with light-theme emerald color', () => {
      const entry = createEntry();
      render(<CatalogResultCard entry={entry} />);

      const banner = screen.getByText('Recomendado pelo PoInT');
      expect(banner.className).toContain('text-emerald-600');
      expect(banner.className).not.toContain('text-emerald-400');
    });

    it('renders metadata chips with light-theme classes', () => {
      const entry = createEntry({
        temaPrincipal: 'Cartografia',
        tipoRecurso: 'Plataforma',
      });
      render(<CatalogResultCard entry={entry} />);

      const chip = screen.getByText('Cartografia');
      expect(chip.className).toContain('bg-gray-200');
      expect(chip.className).toContain('text-gray-700');
      expect(chip.className).not.toContain('bg-white/20');
      expect(chip.className).not.toContain('text-white');
    });

    it('renders guidance text with light-theme classes', () => {
      const entry = createEntry({ useEstRecursoPara: 'Finding maps' });
      render(<CatalogResultCard entry={entry} />);

      const guidance = screen.getByText('Finding maps');
      expect(guidance.className).toContain('text-gray-700');

      const label = screen.getByText('Use este recurso para:');
      expect(label.className).toContain('text-gray-900');
    });

    it('renders thumbnail placeholder with light-theme background', () => {
      const entry = createEntry();
      const { container } = render(<CatalogResultCard entry={entry} />);

      const thumbnailContainer = container.querySelector('.bg-gray-100');
      expect(thumbnailContainer).toBeInTheDocument();
    });

    it('renders action buttons', () => {
      const entry = createEntry({
        linkMapa: 'https://map.example.com',
        linkDownload: 'https://download.example.com',
      });
      render(<CatalogResultCard entry={entry} />);

      expect(screen.getByText('Ver no mapa')).toBeInTheDocument();
      expect(screen.getByText('Descarregar')).toBeInTheDocument();
    });

    it('renders action buttons with correct href and target', () => {
      const entry = createEntry({ linkMapa: 'https://map.example.com' });
      render(<CatalogResultCard entry={entry} />);

      const link = screen.getByRole('link', { name: 'Ver no mapa' });
      expect(link).toHaveAttribute('href', 'https://map.example.com');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('limits action buttons to 4', () => {
      const entry = createEntry({
        linkMapa: 'https://a.com',
        linkDownload: 'https://b.com',
        linkMetadados: 'https://c.com',
        linkApiWebservice: 'https://d.com',
        linkDocumentacao: 'https://e.com',
        linkPrincipal: 'https://f.com',
      });
      const { container } = render(<CatalogResultCard entry={entry} />);

      const links = container.querySelectorAll('a');
      expect(links.length).toBeLessThanOrEqual(4);
    });

    it('renders Metadados button with neutral border style', () => {
      const entry = createEntry({ linkMetadados: 'https://meta.example.com' });
      render(<CatalogResultCard entry={entry} />);

      const btn = screen.getByRole('link', { name: /Metadados/i });
      expect(btn.className).toContain('border');
      expect(btn.className).toContain('bg-gray-50');
      expect(btn.className).not.toContain('bg-gray-100');
    });

    it('renders Documentação button with neutral border style', () => {
      const entry = createEntry({ linkDocumentacao: 'https://docs.example.com' });
      render(<CatalogResultCard entry={entry} />);

      const btn = screen.getByRole('link', { name: /Documentação/i });
      expect(btn.className).toContain('border');
      expect(btn.className).toContain('bg-gray-50');
    });

    it('renders Descarregar button with neutral border style', () => {
      const entry = createEntry({ linkDownload: 'https://dl.example.com' });
      render(<CatalogResultCard entry={entry} />);

      const btn = screen.getByRole('link', { name: /Descarregar/i });
      expect(btn.className).toContain('border');
      expect(btn.className).toContain('bg-gray-50');
    });

    it('renders API button with primary green style', () => {
      const entry = createEntry({ linkApiWebservice: 'https://api.example.com' });
      render(<CatalogResultCard entry={entry} />);

      const btn = screen.getByRole('link', { name: /API/i });
      expect(btn.className).toContain('bg-emerald-600');
      expect(btn.className).toContain('text-white');
    });

    it('renders Abrir recurso button with primary green style', () => {
      const entry = createEntry({ linkPrincipal: 'https://recurso.example.com' });
      render(<CatalogResultCard entry={entry} />);

      const btn = screen.getByRole('link', { name: /Abrir recurso/i });
      expect(btn.className).toContain('bg-emerald-600');
      expect(btn.className).toContain('text-white');
    });

    it('renders Ver no mapa button keeping blue style', () => {
      const entry = createEntry({ linkMapa: 'https://map.example.com' });
      render(<CatalogResultCard entry={entry} />);

      const btn = screen.getByRole('link', { name: /Ver no mapa/i });
      expect(btn.className).toContain('bg-blue-600');
      expect(btn.className).toContain('text-white');
    });

    it.each([
      ['linkMetadados',     'https://meta.example.com', /Metadados/i],
      ['linkDocumentacao',  'https://docs.example.com', /Documentação/i],
      ['linkDownload',      'https://dl.example.com',   /Descarregar/i],
      ['linkMapa',          'https://map.example.com',  /Ver no mapa/i],
      ['linkApiWebservice', 'https://api.example.com',  /API/i],
      ['linkPrincipal',     'https://rec.example.com',  /Abrir recurso/i],
    ] as const)('renders an svg icon inside %s button', (field, url, label) => {
      const entry = createEntry({ [field]: url });
      render(<CatalogResultCard entry={entry} />);

      const btn = screen.getByRole('link', { name: label });
      expect(btn.querySelector('svg')).toBeInTheDocument();
    });
  });

  describe('compact layout', () => {
    it('renders with light-theme background classes', () => {
      const entry = createEntry();
      const { container } = render(<CatalogResultCard entry={entry} compact />);

      const card = container.firstElementChild;
      expect(card?.className).toContain('bg-white');
      expect(card?.className).toContain('border-gray-200');
      expect(card?.className).not.toContain('bg-[#1e1b26]');
    });

    it('renders title with light-theme text', () => {
      const entry = createEntry();
      render(<CatalogResultCard entry={entry} compact />);

      const title = screen.getByText('Test Resource');
      expect(title.className).toContain('text-gray-900');
    });

    it('renders description with light-theme text', () => {
      const entry = createEntry();
      render(<CatalogResultCard entry={entry} compact />);

      const desc = screen.getByText('A short description of the test resource.');
      expect(desc.className).toContain('text-gray-600');
    });

    it('does not render metadata chips in compact mode', () => {
      const entry = createEntry({ temaPrincipal: 'Cartografia' });
      render(<CatalogResultCard entry={entry} compact />);

      expect(screen.queryByText('Cartografia')).not.toBeInTheDocument();
    });

    it('does not render action buttons in compact mode', () => {
      const entry = createEntry({ linkMapa: 'https://map.example.com' });
      render(<CatalogResultCard entry={entry} compact />);

      expect(screen.queryByText('Ver no mapa')).not.toBeInTheDocument();
    });
  });
});
