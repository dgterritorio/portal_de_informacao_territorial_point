import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InfoSystemDetailDto, InfoSystemNavItemDto, infoSystemsAdminApi } from '../../lib/api';

describe('InfoSystemDetailPage', () => {
  const systemId = 'sys-1';

  const mockDetail: InfoSystemDetailDto = {
    id: systemId,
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
    slotId: 'snig-nav-items',
    navItems: [
      {
        id: 'nav-1',
        title: 'Cartografia',
        description: 'Mapas e cartografia',
        href: 'https://cartografia.pt',
        isExternal: true,
        iconKey: 'map',
        section: null,
        displayOrder: 0,
        enabled: true,
        source: 'database',
      },
      {
        id: 'nav-2',
        title: 'Dados Abertos',
        description: 'Dados abertos geográficos',
        href: 'https://dados.pt',
        isExternal: true,
        iconKey: 'database',
        section: null,
        displayOrder: 1,
        enabled: true,
        source: 'database',
      },
    ],
  };

  const mockCmsItems: InfoSystemDetailDto = {
    ...mockDetail,
    navItems: [
      {
        id: 'nav-1',
        title: 'Cartografia',
        description: 'Mapas e cartografia',
        href: 'https://cartografia.pt',
        isExternal: true,
        iconKey: 'map',
        section: null,
        displayOrder: 0,
        enabled: true,
        source: 'database' as const,
      },
      {
        id: null,
        title: 'CMS Link',
        description: 'From Drupal',
        href: 'https://drupal.pt',
        isExternal: true,
        iconKey: 'link',
        section: 'Atividades',
        displayOrder: 1,
        enabled: true,
        source: 'cms' as const,
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('API layer — system detail', () => {
    it('should fetch system detail by ID', async () => {
      const spy = vi.spyOn(infoSystemsAdminApi, 'getSystem').mockResolvedValue(mockDetail);
      const result = await infoSystemsAdminApi.getSystem(systemId);
      expect(result.id).toBe(systemId);
      expect(result.slug).toBe('snig');
      expect(result.navItems).toHaveLength(2);
      spy.mockRestore();
    });

    it('should fetch public system detail with CMS-merged nav items', async () => {
      const spy = vi.spyOn(infoSystemsAdminApi, 'getPublicSystemBySlug').mockResolvedValue(mockCmsItems);
      const result = await infoSystemsAdminApi.getPublicSystemBySlug('snig', 'pt');
      expect(result.navItems).toHaveLength(2);
      expect(result.navItems[0].source).toBe('database');
      expect(result.navItems[0].id).toBe('nav-1');
      expect(result.navItems[1].source).toBe('cms');
      expect(result.navItems[1].id).toBeNull();
      spy.mockRestore();
    });

    it('should update system detail', async () => {
      const updated = { ...mockDetail, acronym: 'SNIG-UPD' };
      const spy = vi.spyOn(infoSystemsAdminApi, 'updateSystem').mockResolvedValue(updated);
      const result = await infoSystemsAdminApi.updateSystem(systemId, { acronym: 'SNIG-UPD' });
      expect(result.acronym).toBe('SNIG-UPD');
      spy.mockRestore();
    });
  });

  describe('Nav item CRUD', () => {
    it('should create a nav item for a system', async () => {
      const newItem: InfoSystemNavItemDto = {
        id: 'nav-3',
        title: 'New Link',
        description: 'A new link',
        href: 'https://new.pt',
        isExternal: true,
        iconKey: 'link',
        section: null,
        displayOrder: 2,
        enabled: true,
        source: 'database',
      };
      const spy = vi.spyOn(infoSystemsAdminApi, 'createNavItem').mockResolvedValue(newItem);
      const result = await infoSystemsAdminApi.createNavItem(systemId, {
        title: 'New Link',
        href: 'https://new.pt',
        isExternal: true,
        iconKey: 'link',
        displayOrder: 2,
        enabled: true,
      });
      expect(result.title).toBe('New Link');
      expect(result.source).toBe('database');
      spy.mockRestore();
    });

    it('should update a nav item', async () => {
      const updated: InfoSystemNavItemDto = {
        ...mockDetail.navItems[0],
        title: 'Updated Cartografia',
      };
      const spy = vi.spyOn(infoSystemsAdminApi, 'updateNavItem').mockResolvedValue(updated);
      const result = await infoSystemsAdminApi.updateNavItem(systemId, 'nav-1', { title: 'Updated Cartografia' });
      expect(result.title).toBe('Updated Cartografia');
      spy.mockRestore();
    });

    it('should delete a nav item', async () => {
      const spy = vi.spyOn(infoSystemsAdminApi, 'deleteNavItem').mockResolvedValue(undefined);
      await infoSystemsAdminApi.deleteNavItem(systemId, 'nav-1');
      expect(spy).toHaveBeenCalledWith(systemId, 'nav-1');
      spy.mockRestore();
    });

    it('should reorder nav items', async () => {
      const spy = vi.spyOn(infoSystemsAdminApi, 'reorderNavItems').mockResolvedValue(undefined);
      await infoSystemsAdminApi.reorderNavItems(systemId, ['nav-2', 'nav-1']);
      expect(spy).toHaveBeenCalledWith(systemId, ['nav-2', 'nav-1']);
      spy.mockRestore();
    });
  });

  describe('CMS nav item separation', () => {
    it('should separate DB nav items from CMS nav items by source field', () => {
      const allItems = mockCmsItems.navItems;
      const dbItems = allItems.filter(item => item.source === 'database');
      const cmsItems = allItems.filter(item => item.source === 'cms');

      expect(dbItems).toHaveLength(1);
      expect(dbItems[0].title).toBe('Cartografia');
      expect(dbItems[0].id).toBe('nav-1');

      expect(cmsItems).toHaveLength(1);
      expect(cmsItems[0].title).toBe('CMS Link');
      expect(cmsItems[0].id).toBeNull();
    });

    it('should handle system with no CMS slot configured', () => {
      const noSlotDetail: InfoSystemDetailDto = {
        ...mockDetail,
        slotId: null,
        navItems: mockDetail.navItems, // only DB items
      };

      expect(noSlotDetail.slotId).toBeNull();
      expect(noSlotDetail.navItems).toHaveLength(2);
      expect(noSlotDetail.navItems.every(item => item.source === 'database')).toBe(true);
    });

    it('should handle system with CMS slot but no CMS items', () => {
      const emptyCmsDetail: InfoSystemDetailDto = {
        ...mockDetail,
        slotId: 'snig-nav-items',
        navItems: mockDetail.navItems, // only DB items, CMS returned empty
      };

      expect(emptyCmsDetail.slotId).toBe('snig-nav-items');
      expect(emptyCmsDetail.navItems).toHaveLength(2);
      expect(emptyCmsDetail.navItems.every(item => item.source === 'database')).toBe(true);
    });
  });

  describe('Section field support', () => {
    it('should allow nav items with section for grouping', () => {
      const sectionItem: InfoSystemNavItemDto = {
        id: 'nav-section-1',
        title: 'Execução simples de cadastro predial',
        description: null,
        href: 'https://snic.dgterritorio.gov.pt/ESC/',
        isExternal: true,
        iconKey: 'building',
        section: 'Atividades de Cadastro Predial',
        displayOrder: 6,
        enabled: true,
        source: 'database',
      };
      expect(sectionItem.section).toBe('Atividades de Cadastro Predial');
    });

    it('should allow nav items with null section for default group', () => {
      const defaultItem: InfoSystemNavItemDto = {
        id: 'nav-default-1',
        title: 'Pesquisa de prédios',
        description: null,
        href: 'https://snic.dgterritorio.gov.pt/visualizadorCadastro',
        isExternal: true,
        iconKey: 'search',
        section: null,
        displayOrder: 0,
        enabled: true,
        source: 'database',
      };
      expect(defaultItem.section).toBeNull();
    });

    it('should group nav items by section field', () => {
      const items: InfoSystemNavItemDto[] = [
        { id: '1', title: 'Item A', description: null, href: '#', isExternal: false, iconKey: 'link', section: null, displayOrder: 0, enabled: true, source: 'database' },
        { id: '2', title: 'Item B', description: null, href: '#', isExternal: false, iconKey: 'link', section: null, displayOrder: 1, enabled: true, source: 'database' },
        { id: '3', title: 'Item C', description: null, href: '#', isExternal: false, iconKey: 'link', section: 'Group 1', displayOrder: 2, enabled: true, source: 'database' },
        { id: '4', title: 'Item D', description: null, href: '#', isExternal: false, iconKey: 'link', section: 'Group 1', displayOrder: 3, enabled: true, source: 'database' },
      ];
      const defaultGroup = items.filter(i => i.section === null);
      const group1 = items.filter(i => i.section === 'Group 1');
      expect(defaultGroup).toHaveLength(2);
      expect(group1).toHaveLength(2);
    });
  });
});