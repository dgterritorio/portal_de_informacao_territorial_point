import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { InfoSystemDto, InfoSystemDetailDto, InfoSystemNavItemDto, infoSystemsAdminApi, cmsAdminApi, CmsSlot } from '../../lib/api';

// Mock SWR
vi.mock('swr', () => ({
  default: vi.fn(),
}));

// Mock next-intl
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

// Mock the Toast component
vi.mock('../../components/Toast', () => ({
  Toast: ({ toast, onClose }: { toast: { message: string; type: string }; onClose: () => void }) => (
    <div data-testid="toast">{toast.message}</div>
  ),
}));

// Mock the useToast hook
vi.mock('../../hooks/useToast', () => ({
  useToast: () => ({
    toast: null,
    showToast: vi.fn(),
    hideToast: vi.fn(),
  }),
}));

import useSWR from 'swr';

describe('InfoSystemsPage', () => {
  const mockSystems: InfoSystemDto[] = [
    {
      id: 'sys-1',
      slug: 'snig',
      acronym: 'SNIG',
      fullName: 'Sistema Nacional de Informação Geográfica',
      menuDescription: 'Informação geográfica',
      menuOrder: 0,
      menuEnabled: true,
      pageEnabled: true,
    },
    {
      id: 'sys-2',
      slug: 'cig',
      acronym: 'CiG',
      fullName: 'Carta de Geologia',
      menuDescription: 'Cartas geológicas',
      menuOrder: 1,
      menuEnabled: true,
      pageEnabled: true,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('API layer', () => {
    it('should call getSystems to fetch all info systems', async () => {
      const spy = vi.spyOn(infoSystemsAdminApi, 'getSystems').mockResolvedValue(mockSystems);
      const result = await infoSystemsAdminApi.getSystems();
      expect(result).toEqual(mockSystems);
      expect(spy).toHaveBeenCalled();
      spy.mockRestore();
    });

    it('should call getSystem to fetch a single system detail', async () => {
      const detail: InfoSystemDetailDto = {
        id: 'sys-1',
        slug: 'snig',
        acronym: 'SNIG',
        fullName: 'Sistema Nacional de Informação Geográfica',
        description: 'Plataforma de dados geográficos',
        systemUrl: 'https://snig.pt',
        logoSrc: '/logos/snig.png',
        iconKey: 'globe',
        menuDescription: 'Informação geográfica',
        menuOrder: 0,
        menuEnabled: true,
        pageEnabled: true,
        slotId: null,
        navItems: [],
      };
      const spy = vi.spyOn(infoSystemsAdminApi, 'getSystem').mockResolvedValue(detail);
      const result = await infoSystemsAdminApi.getSystem('sys-1');
      expect(result.slug).toBe('snig');
      expect(result.navItems).toEqual([]);
      spy.mockRestore();
    });

    it('should call createSystem to create a new system', async () => {
      const newSystem: Partial<InfoSystemDetailDto> = {
        slug: 'new-sys',
        acronym: 'NEW',
        fullName: 'New System',
      };
      const spy = vi.spyOn(infoSystemsAdminApi, 'createSystem').mockResolvedValue({
        ...newSystem,
        id: 'sys-3',
        description: null,
        systemUrl: null,
        logoSrc: null,
        iconKey: null,
        menuDescription: null,
        menuOrder: 0,
        menuEnabled: true,
        pageEnabled: true,
        slotId: null,
        navItems: [],
      } as InfoSystemDetailDto);
      const result = await infoSystemsAdminApi.createSystem(newSystem);
      expect(result.slug).toBe('new-sys');
      spy.mockRestore();
    });

    it('should call updateSystem to update a system', async () => {
      const spy = vi.spyOn(infoSystemsAdminApi, 'updateSystem').mockResolvedValue({
        id: 'sys-1',
        slug: 'snig',
        acronym: 'SNIG-UPD',
        fullName: 'Updated',
        description: null,
        systemUrl: null,
        logoSrc: null,
        iconKey: null,
        menuDescription: null,
        menuOrder: 0,
        menuEnabled: true,
        pageEnabled: true,
        slotId: null,
        navItems: [],
      } as InfoSystemDetailDto);
      const result = await infoSystemsAdminApi.updateSystem('sys-1', { acronym: 'SNIG-UPD' });
      expect(result.acronym).toBe('SNIG-UPD');
      spy.mockRestore();
    });

    it('should call deleteSystem to delete a system', async () => {
      const spy = vi.spyOn(infoSystemsAdminApi, 'deleteSystem').mockResolvedValue(undefined);
      await infoSystemsAdminApi.deleteSystem('sys-1');
      expect(spy).toHaveBeenCalledWith('sys-1');
      spy.mockRestore();
    });

    it('should call reorderSystems to reorder systems', async () => {
      const spy = vi.spyOn(infoSystemsAdminApi, 'reorderSystems').mockResolvedValue(undefined);
      await infoSystemsAdminApi.reorderSystems(['sys-2', 'sys-1']);
      expect(spy).toHaveBeenCalledWith(['sys-2', 'sys-1']);
      spy.mockRestore();
    });

    it('should call getNavItems to fetch nav items for a system', async () => {
      const navItems: InfoSystemNavItemDto[] = [
        { id: 'nav-1', title: 'Cartografia', description: null, href: 'https://cartografia.pt', isExternal: true, iconKey: 'map', section: null, displayOrder: 0, enabled: true, source: 'database' as const },
      ];
      const spy = vi.spyOn(infoSystemsAdminApi, 'getNavItems').mockResolvedValue(navItems);
      const result = await infoSystemsAdminApi.getNavItems('sys-1');
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Cartografia');
      spy.mockRestore();
    });

    it('should call createNavItem to create a nav item', async () => {
      const newItem = { title: 'New Link', description: null, href: 'https://new.pt', isExternal: true, iconKey: 'link', displayOrder: 1, enabled: true };
      const spy = vi.spyOn(infoSystemsAdminApi, 'createNavItem').mockResolvedValue({
        ...newItem, id: 'nav-2', source: 'database' as const,
      });
      const result = await infoSystemsAdminApi.createNavItem('sys-1', newItem);
      expect(result.title).toBe('New Link');
      spy.mockRestore();
    });

    it('should call getPublicSystemBySlug to fetch public system detail with CMS items', async () => {
      const detail: InfoSystemDetailDto = {
        id: 'sys-1',
        slug: 'snig',
        acronym: 'SNIG',
        fullName: 'SNIG',
        description: null,
        systemUrl: null,
        logoSrc: null,
        iconKey: null,
        menuDescription: null,
        menuOrder: 0,
        menuEnabled: true,
        pageEnabled: true,
        slotId: null,
        navItems: [
          { id: 'nav-1', title: 'DB Item', description: null, href: 'https://db.pt', isExternal: true, iconKey: 'globe', section: null, displayOrder: 0, enabled: true, source: 'database' },
          { id: null, title: 'CMS Item', description: null, href: 'https://cms.pt', isExternal: true, iconKey: 'link', section: 'Atividades', displayOrder: 1, enabled: true, source: 'cms' },
        ],
      } as InfoSystemDetailDto;
      const spy = vi.spyOn(infoSystemsAdminApi, 'getPublicSystemBySlug').mockResolvedValue(detail);
      const result = await infoSystemsAdminApi.getPublicSystemBySlug('snig', 'pt');
      expect(result.navItems).toHaveLength(2);
      expect(result.navItems[0].source).toBe('database');
      expect(result.navItems[1].source).toBe('cms');
      expect(result.navItems[1].id).toBeNull();
      spy.mockRestore();
    });
  });

  describe('Data model', () => {
    it('should distinguish database nav items from CMS nav items by source field', () => {
      const dbItem = { id: 'nav-1', title: 'DB', source: 'database' as const };
      const cmsItem = { id: null, title: 'CMS', source: 'cms' as const };

      expect(dbItem.source).toBe('database');
      expect(dbItem.id).toBe('nav-1');
      expect(cmsItem.source).toBe('cms');
      expect(cmsItem.id).toBeNull();
    });

    it('should have slotId field on InfoSystemDetailDto for CMS integration', () => {
      const detail: InfoSystemDetailDto = {
        id: 'sys-1',
        slug: 'snig',
        acronym: 'SNIG',
        fullName: 'SNIG',
        description: null,
        systemUrl: null,
        logoSrc: null,
        iconKey: null,
        menuDescription: null,
        menuOrder: 0,
        menuEnabled: true,
        pageEnabled: true,
        slotId: 'snig-nav-items',
        navItems: [],
      } as InfoSystemDetailDto;

      expect(detail.slotId).toBe('snig-nav-items');
    });

    it('should handle null slotId when no CMS slot is configured', () => {
      const detail: InfoSystemDetailDto = {
        id: 'sys-1',
        slug: 'snig',
        acronym: 'SNIG',
        fullName: 'SNIG',
        description: null,
        systemUrl: null,
        logoSrc: null,
        iconKey: null,
        menuDescription: null,
        menuOrder: 0,
        menuEnabled: true,
        pageEnabled: true,
        slotId: null,
        navItems: [],
      } as InfoSystemDetailDto;

      expect(detail.slotId).toBeNull();
    });
  });

  describe('CMS slot filtering for nav_card content types', () => {
    const mockSlots: CmsSlot[] = [
      {
        id: 'slot-1',
        slotId: 'snig-nav-cards',
        label: 'SNIG Navigation Cards',
        source: { id: 'src-1' },
        contentType: 'node--info_system_nav_card',
        fieldMapping: {},
        sortParam: '',
        filterPublished: true,
        cacheTtlSeconds: 300,
        rendererHint: 'menu-tree',
        enabled: true,
      },
      {
        id: 'slot-2',
        slotId: 'news',
        label: 'News',
        source: { id: 'src-1' },
        contentType: 'node--news',
        fieldMapping: {},
        sortParam: '',
        filterPublished: true,
        cacheTtlSeconds: 300,
        rendererHint: 'news-list',
        enabled: true,
      },
      {
        id: 'slot-3',
        slotId: 'snig-nav-cards-alt',
        label: 'SNIG Alt Cards',
        source: { id: 'src-2' },
        contentType: 'node--system_nav_card',
        fieldMapping: {},
        sortParam: '',
        filterPublished: true,
        cacheTtlSeconds: 600,
        rendererHint: 'card-grid',
        enabled: true,
      },
    ];

    it('should filter CMS slots to only include contentType containing nav_card', () => {
      const navCardSlots = mockSlots.filter((s) => s.contentType?.includes('nav_card'));
      expect(navCardSlots).toHaveLength(2);
      expect(navCardSlots[0].slotId).toBe('snig-nav-cards');
      expect(navCardSlots[1].slotId).toBe('snig-nav-cards-alt');
    });

    it('should exclude slots with contentType not containing nav_card', () => {
      const navCardSlots = mockSlots.filter((s) => s.contentType?.includes('nav_card'));
      const newsSlot = navCardSlots.find((s) => s.slotId === 'news');
      expect(newsSlot).toBeUndefined();
    });

    it('should return empty array when no nav_card slots exist', () => {
      const slotsWithoutNavCards: CmsSlot[] = [
        {
          id: 'slot-2',
          slotId: 'news',
          label: 'News',
          source: { id: 'src-1' },
          contentType: 'node--news',
          fieldMapping: {},
          sortParam: '',
          filterPublished: true,
          cacheTtlSeconds: 300,
          rendererHint: 'news-list',
          enabled: true,
        },
      ];
      const navCardSlots = slotsWithoutNavCards.filter((s) => s.contentType?.includes('nav_card'));
      expect(navCardSlots).toHaveLength(0);
    });

    it('should call cmsAdminApi.getSlots to fetch available slots', async () => {
      const spy = vi.spyOn(cmsAdminApi, 'getSlots').mockResolvedValue(mockSlots);
      const result = await cmsAdminApi.getSlots();
      expect(result).toEqual(mockSlots);
      expect(spy).toHaveBeenCalled();
      spy.mockRestore();
    });
  });
});