// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { act } from '@testing-library/react';
import { MapSearchResults } from './MapSearchResults';
import type { PointItem } from '@/lib/pointCollectionApi';

afterEach(cleanup);

const createItem = (overrides: Partial<PointItem> = {}): PointItem => ({
  id: '1',
  title: 'Test Item',
  ...overrides,
});

describe('MapSearchResults', () => {
  const defaultProps = {
    results: [] as PointItem[],
    onSelectItem: vi.fn(),
    hintText: 'Search hint',
    hintActionText: 'Scroll down',
    hintTooltipText: 'Tooltip text',
    onScrollToMap: vi.fn(),
    viewInSnigLabel: 'View in SNIG',
  };

  it('returns null when results are empty', () => {
    const { container } = render(<MapSearchResults {...defaultProps} />);
    expect(container.innerHTML).toBe('');
  });

  it('renders container with white/light-theme background classes', () => {
    const items = [createItem()];
    const { container } = render(<MapSearchResults {...defaultProps} results={items} />);

    const panel = container.querySelector('[data-testid="map-search-results"]');
    expect(panel?.className).toContain('bg-white');
    expect(panel?.className).toContain('border-gray-200');
    expect(panel?.className).toContain('shadow-xl');
    expect(panel?.className).not.toContain('bg-[#1e1b26]');
    expect(panel?.className).not.toContain('backdrop-blur');
  });

  it('renders result item titles with light-theme text', () => {
    const items = [createItem({ id: '1', title: 'SNIG Portal' })];
    render(<MapSearchResults {...defaultProps} results={items} />);

    const title = screen.getByText('SNIG Portal');
    expect(title.className).toContain('text-gray-900');
    expect(title.className).not.toContain('text-white');
  });

  it('renders result item descriptions with light-theme text', () => {
    const items = [createItem({ id: '1', title: 'Resource', description: 'A map resource' })];
    render(<MapSearchResults {...defaultProps} results={items} />);

    const desc = screen.getByText('A map resource');
    expect(desc.className).toContain('text-gray-600');
    expect(desc.className).not.toContain('text-white');
  });

  it('renders WMS badge with primary color', () => {
    const items = [createItem({ id: '1', title: 'Resource', wmsUrl: 'http://example.com/wms' })];
    render(<MapSearchResults {...defaultProps} results={items} />);

    const badge = screen.getByText('WMS');
    expect(badge.className).toContain('bg-primary-500');
    expect(badge.className).toContain('text-white');
  });

  it('renders result items with light-theme hover class', () => {
    const items = [createItem({ id: '1', title: 'Resource' })];
    render(<MapSearchResults {...defaultProps} results={items} />);

    const button = screen.getByRole('button', { name: /Resource/ });
    expect(button.className).toContain('hover:bg-gray-100');
    expect(button.className).not.toContain('hover:bg-white/15');
  });

  it('renders footer hint text with light-theme classes', () => {
    const items = [createItem()];
    render(<MapSearchResults {...defaultProps} results={items} />);

    const hint = screen.getByText('Search hint');
    expect(hint.className).toContain('text-gray-400');
    expect(hint.className).not.toContain('text-white/50');
  });

  it('renders footer action button with light-theme classes', () => {
    const items = [createItem()];
    render(<MapSearchResults {...defaultProps} results={items} />);

    const actionBtn = screen.getByText('Scroll down');
    expect(actionBtn.parentElement?.className).toContain('text-gray-500');
    expect(actionBtn.parentElement?.className).toContain('hover:text-gray-900');
    expect(actionBtn.parentElement?.className).not.toContain('text-white/70');
  });

  it('renders footer divider with light-theme border', () => {
    const items = [createItem()];
    const { container } = render(<MapSearchResults {...defaultProps} results={items} />);

    const dividers = container.querySelectorAll('.border-t');
    const divider = Array.from(dividers).find((d) => d.className.includes('border-gray-200'));
    expect(divider).toBeInTheDocument();
  });

  it('calls onSelectItem when a result is clicked', () => {
    const onSelectItem = vi.fn();
    const item = createItem({ id: '1', title: 'SNIG Portal' });
    render(<MapSearchResults {...defaultProps} results={[item]} onSelectItem={onSelectItem} />);

    fireEvent.click(screen.getByRole('button', { name: /SNIG Portal/ }));
    expect(onSelectItem).toHaveBeenCalledWith(item);
  });

  it('calls onScrollToMap when the action button is clicked', () => {
    const onScrollToMap = vi.fn();
    const items = [createItem()];
    render(<MapSearchResults {...defaultProps} results={items} onScrollToMap={onScrollToMap} />);

    const actionBtn = screen.getByText('Scroll down').closest('button')!;
    fireEvent.click(actionBtn);
    expect(onScrollToMap).toHaveBeenCalledOnce();
  });

  it('renders multiple results', () => {
    const items = [
      createItem({ id: '1', title: 'Resource A' }),
      createItem({ id: '2', title: 'Resource B' }),
      createItem({ id: '3', title: 'Resource C' }),
    ];
    render(<MapSearchResults {...defaultProps} results={items} />);

    expect(screen.getByText('Resource A')).toBeInTheDocument();
    expect(screen.getByText('Resource B')).toBeInTheDocument();
    expect(screen.getByText('Resource C')).toBeInTheDocument();
  });

  // Tab-related tests

  it('shows no tabs when all results have no topicCats', () => {
    const items = [
      createItem({ id: '1', title: 'A' }),
      createItem({ id: '2', title: 'B' }),
    ];
    render(<MapSearchResults {...defaultProps} results={items} />);
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('shows no tabs when only one distinct topicCat exists', () => {
    const items = [
      createItem({ id: '1', title: 'A', topicCats: ['environment'] }),
      createItem({ id: '2', title: 'B', topicCats: ['environment'] }),
    ];
    render(<MapSearchResults {...defaultProps} results={items} />);
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('shows "Todos" and theme tabs when multiple distinct topicCats exist', () => {
    const items = [
      createItem({ id: '1', title: 'A', topicCats: ['environment'] }),
      createItem({ id: '2', title: 'B', topicCats: ['location'] }),
    ];
    render(<MapSearchResults {...defaultProps} results={items} />);
    expect(screen.getByRole('tab', { name: /todos/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /ambiente/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /localiza/i })).toBeInTheDocument();
  });

  it('shows at most 5 theme tabs (plus Todos)', () => {
    const items = [
      createItem({ id: '1', title: 'A', topicCats: ['environment'] }),
      createItem({ id: '2', title: 'B', topicCats: ['location'] }),
      createItem({ id: '3', title: 'C', topicCats: ['transportation'] }),
      createItem({ id: '4', title: 'D', topicCats: ['boundaries'] }),
      createItem({ id: '5', title: 'E', topicCats: ['elevation'] }),
      createItem({ id: '6', title: 'F', topicCats: ['oceans'] }),
    ];
    render(<MapSearchResults {...defaultProps} results={items} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(6); // "Todos" + max 5 themes
  });

  it('filters results when a theme tab is clicked', () => {
    const items = [
      createItem({ id: '1', title: 'Env Item', topicCats: ['environment'] }),
      createItem({ id: '2', title: 'Loc Item', topicCats: ['location'] }),
    ];
    render(<MapSearchResults {...defaultProps} results={items} />);

    fireEvent.click(screen.getByRole('tab', { name: /ambiente/i }));

    expect(screen.getByText('Env Item')).toBeInTheDocument();
    expect(screen.queryByText('Loc Item')).not.toBeInTheDocument();
  });

  it('shows all results when "Todos" tab is clicked after filtering', () => {
    const items = [
      createItem({ id: '1', title: 'Env Item', topicCats: ['environment'] }),
      createItem({ id: '2', title: 'Loc Item', topicCats: ['location'] }),
    ];
    render(<MapSearchResults {...defaultProps} results={items} />);

    fireEvent.click(screen.getByRole('tab', { name: /ambiente/i }));
    fireEvent.click(screen.getByRole('tab', { name: /todos/i }));

    expect(screen.getByText('Env Item')).toBeInTheDocument();
    expect(screen.getByText('Loc Item')).toBeInTheDocument();
  });

  it('does not render type badge (removed field)', () => {
    const items = [createItem({ id: '1', title: 'Resource' })];
    render(<MapSearchResults {...defaultProps} results={items} />);
    // type badge no longer rendered — test that no spurious text appears
    expect(screen.queryByText('dataset')).not.toBeInTheDocument();
  });

  // SNIG link

  it('renders a link to the SNIG portal when externalUrl is present', () => {
    const items = [createItem({ id: '1', title: 'Resource', externalUrl: 'https://snig.dgterritorio.gov.pt/rndg/srv/por/catalog.search#/metadata/abc' })];
    render(<MapSearchResults {...defaultProps} results={items} />);

    const link = screen.getByRole('link', { name: 'View in SNIG' });
    expect(link).toHaveAttribute('href', 'https://snig.dgterritorio.gov.pt/rndg/srv/por/catalog.search#/metadata/abc');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('does not render a SNIG link when externalUrl is absent', () => {
    const items = [createItem({ id: '1', title: 'Resource' })];
    render(<MapSearchResults {...defaultProps} results={items} />);
    expect(screen.queryByRole('link', { name: 'View in SNIG' })).not.toBeInTheDocument();
  });

  it('clicking the SNIG link does not trigger onSelectItem', () => {
    const onSelectItem = vi.fn();
    const items = [createItem({ id: '1', title: 'Resource', externalUrl: 'https://snig.test/metadata/abc' })];
    render(<MapSearchResults {...defaultProps} results={items} onSelectItem={onSelectItem} />);

    fireEvent.click(screen.getByRole('link', { name: 'View in SNIG' }));
    expect(onSelectItem).not.toHaveBeenCalled();
  });
});
