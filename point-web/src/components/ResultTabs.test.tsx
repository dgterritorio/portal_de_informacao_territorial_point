// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ResultTabs } from './ResultTabs';

afterEach(cleanup);

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      'tabs.todos': 'Todos',
      'tabs.plataformas': 'Plataformas',
      'tabs.apis': 'APIs',
      'tabs.indicadores': 'Indicadores',
      'tabs.documentos': 'Documentos',
      'tabs.ajuda': 'Ajuda',
      'tabs.web': 'Web',
    };
    return map[key] ?? key;
  },
}));

describe('ResultTabs', () => {
  const defaultTabCounts: Record<string, number> = {
    todos: 10,
    plataformas: 5,
    apis: 3,
    web: 2,
  };

  it('renders tabs with counts', () => {
    render(
      <ResultTabs
        activeTab="todos"
        tabCounts={defaultTabCounts}
        onTabChange={() => {}}
      />,
    );

    expect(screen.getByRole('tab', { name: /Todos/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Plataformas/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /APIs/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Web/i })).toBeInTheDocument();
  });

  it('hides tabs with zero count except "todos"', () => {
    const counts = { todos: 5, web: 3 };
    render(
      <ResultTabs
        activeTab="todos"
        tabCounts={counts}
        onTabChange={() => {}}
      />,
    );

    expect(screen.getByRole('tab', { name: /Todos/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Web/i })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Plataformas/i })).not.toBeInTheDocument();
  });

  it('applies light-theme active tab classes', () => {
    render(
      <ResultTabs
        activeTab="plataformas"
        tabCounts={defaultTabCounts}
        onTabChange={() => {}}
      />,
    );

    const activeTab = screen.getByRole('tab', { name: /Plataformas/i });
    expect(activeTab.className).toContain('border-primary-600');
    expect(activeTab.className).toContain('text-primary-600');
    expect(activeTab.getAttribute('aria-selected')).toBe('true');
  });

  it('applies light-theme inactive tab classes', () => {
    render(
      <ResultTabs
        activeTab="todos"
        tabCounts={defaultTabCounts}
        onTabChange={() => {}}
      />,
    );

    const inactiveTab = screen.getByRole('tab', { name: /APIs/i });
    expect(inactiveTab.className).toContain('text-gray-500');
    expect(inactiveTab.getAttribute('aria-selected')).toBe('false');
  });

  it('applies light-theme count badge classes', () => {
    render(
      <ResultTabs
        activeTab="todos"
        tabCounts={defaultTabCounts}
        onTabChange={() => {}}
      />,
    );

    // Active tab badge
    const activeTab = screen.getByRole('tab', { name: /Todos/i });
    const activeBadge = activeTab.querySelector('span');
    expect(activeBadge?.className).toContain('bg-primary-100');
    expect(activeBadge?.className).toContain('text-primary-700');

    // Inactive tab badge
    const inactiveTab = screen.getByRole('tab', { name: /APIs/i });
    const inactiveBadge = inactiveTab.querySelector('span');
    expect(inactiveBadge?.className).toContain('bg-gray-200');
    expect(inactiveBadge?.className).toContain('text-gray-600');
  });

  it('uses light-theme border on tab bar', () => {
    const { container } = render(
      <ResultTabs
        activeTab="todos"
        tabCounts={defaultTabCounts}
        onTabChange={() => {}}
      />,
    );

    const tablist = container.querySelector('[role="tablist"]');
    expect(tablist?.className).toContain('border-gray-200');
    expect(tablist?.className).not.toContain('border-white');
  });

  it('calls onTabChange when a tab is clicked', () => {
    const onTabChange = vi.fn();
    render(
      <ResultTabs
        activeTab="todos"
        tabCounts={defaultTabCounts}
        onTabChange={onTabChange}
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: /APIs/i }));
    expect(onTabChange).toHaveBeenCalledWith('apis');
  });

  it('displays count numbers in badges', () => {
    render(
      <ResultTabs
        activeTab="todos"
        tabCounts={defaultTabCounts}
        onTabChange={() => {}}
      />,
    );

    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });
});
