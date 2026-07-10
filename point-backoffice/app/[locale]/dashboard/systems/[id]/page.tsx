'use client';

import { useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import useSWR from 'swr';
import { useTranslations } from 'next-intl';
import { infoSystemsAdminApi, cmsAdminApi, InfoSystemDetailDto, InfoSystemNavItemDto, SlotTemplateDto } from '@/lib/api';
import { Toast } from '@/components/Toast';
import { useToast } from '@/hooks/useToast';
import Link from 'next/link';

const emptyNavItem: Partial<InfoSystemNavItemDto> = {
  title: '',
  description: '',
  href: '',
  isExternal: false,
  iconKey: '',
  section: null,
  displayOrder: 0,
  enabled: true,
};

export default function InfoSystemDetailPage() {
  const params = useParams();
  const systemId = params.id as string;
  const t = useTranslations('infoSystems');
  const { toast, showToast, hideToast } = useToast();

  const { data: system, error, isLoading, mutate } = useSWR<InfoSystemDetailDto>(
    systemId ? `info-system-${systemId}` : null,
    () => infoSystemsAdminApi.getSystem(systemId),
  );

  // Fetch public system detail (with CMS-merged nav items) for preview
  const { data: publicSystem } = useSWR<InfoSystemDetailDto>(
    system?.slug ? `info-system-public-${system.slug}` : null,
    () => infoSystemsAdminApi.getPublicSystemBySlug(system!.slug),
  );

  // Separate DB nav items from CMS nav items using the public API response
  const dbNavItems = useMemo(() => {
    if (!system?.navItems) return [];
    return system.navItems.filter((item) => item.source !== 'cms');
  }, [system?.navItems]);

  const cmsNavItems = useMemo(() => {
    if (!publicSystem?.navItems) return [];
    return publicSystem.navItems.filter((item) => item.source === 'cms');
  }, [publicSystem?.navItems]);

  // System edit state
  const [systemForm, setSystemForm] = useState<Partial<InfoSystemDetailDto>>({});
  const [systemEditing, setSystemEditing] = useState(false);
  const [systemSubmitting, setSystemSubmitting] = useState(false);

  // Nav item modal state
  const [navModalOpen, setNavModalOpen] = useState(false);
  const [editingNavItem, setEditingNavItem] = useState<InfoSystemNavItemDto | null>(null);
  const [navForm, setNavForm] = useState<Partial<InfoSystemNavItemDto>>(emptyNavItem);
  const [navSubmitting, setNavSubmitting] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Slot creation from template state
  const { data: templates } = useSWR<SlotTemplateDto[]>('cms-slot-templates', cmsAdminApi.getSlotTemplates);
  const { data: cmsSources } = useSWR('cms-sources-for-systems', cmsAdminApi.getSources);
  const [createSlotModalOpen, setCreateSlotModalOpen] = useState(false);
  const [slotForm, setSlotForm] = useState({ slotId: '', sourceId: '', templateId: 'info_system_nav_card' });
  const [slotSubmitting, setSlotSubmitting] = useState(false);

  const startSystemEdit = () => {
    if (system) {
      setSystemForm({
        slug: system.slug,
        acronym: system.acronym,
        fullName: system.fullName,
        description: system.description,
        systemUrl: system.systemUrl,
        logoSrc: system.logoSrc,
        iconKey: system.iconKey,
        menuDescription: system.menuDescription,
        menuOrder: system.menuOrder,
        menuEnabled: system.menuEnabled,
        pageEnabled: system.pageEnabled,
        slotId: system.slotId,
      });
      setSystemEditing(true);
    }
  };

  const handleSystemSave = async () => {
    setSystemSubmitting(true);
    try {
      await infoSystemsAdminApi.updateSystem(systemId, systemForm);
      showToast(t('reorderSuccess'), 'success');
      setSystemEditing(false);
      mutate();
    } catch {
      showToast(t('failedToSaveSystem'), 'error');
    } finally {
      setSystemSubmitting(false);
    }
  };

  const openCreateNavItem = () => {
    setEditingNavItem(null);
    setNavForm({
      ...emptyNavItem,
      displayOrder: system?.navItems?.length ?? 0,
    });
    setNavModalOpen(true);
  };

  const openEditNavItem = (item: InfoSystemNavItemDto) => {
    setEditingNavItem(item);
    setNavForm({
      title: item.title,
      description: item.description,
      href: item.href,
      isExternal: item.isExternal,
      iconKey: item.iconKey,
      section: item.section,
      displayOrder: item.displayOrder,
      enabled: item.enabled,
    });
    setNavModalOpen(true);
  };

  const handleNavItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNavSubmitting(true);
    try {
      if (editingNavItem) {
        await infoSystemsAdminApi.updateNavItem(systemId, editingNavItem.id!, navForm);
      } else {
        await infoSystemsAdminApi.createNavItem(systemId, navForm);
      }
      showToast(t('reorderSuccess'), 'success');
      setNavModalOpen(false);
      mutate();
    } catch {
      showToast(t('failedToSaveNavItem'), 'error');
    } finally {
      setNavSubmitting(false);
    }
  };

  const handleDeleteNavItem = async (navItemId: string) => {
    try {
      await infoSystemsAdminApi.deleteNavItem(systemId, navItemId);
      setDeleteConfirmId(null);
      mutate();
    } catch {
      showToast(t('failedToDeleteNavItem'), 'error');
    }
  };

  const handleToggleNavItem = async (item: InfoSystemNavItemDto) => {
    try {
      await infoSystemsAdminApi.updateNavItem(systemId, item.id!, {
        ...item,
        enabled: !item.enabled,
      });
      mutate();
    } catch {
      showToast(t('failedToSaveNavItem'), 'error');
    }
  };

  const handleCreateSlotFromTemplate = async () => {
    if (!slotForm.slotId || !slotForm.sourceId) return;
    const template = templates?.find((t) => t.id === slotForm.templateId);
    if (!template) return;
    setSlotSubmitting(true);
    try {
      await cmsAdminApi.createSlot({
        slotId: slotForm.slotId,
        label: `${system!.acronym} Nav Cards`,
        source: { id: slotForm.sourceId },
        contentType: template.contentType,
        fieldMapping: template.fieldMapping,
        sortParam: '',
        filterPublished: template.filterPublished,
        cacheTtlSeconds: template.cacheTtlSeconds,
        rendererHint: template.rendererHint,
        langcodeStrategy: template.langcodeStrategy,
        queryFilters: template.queryFilters ?? {},
        enabled: true,
      });
      // Update the system with the new slotId
      await infoSystemsAdminApi.updateSystem(systemId, { slotId: slotForm.slotId });
      setCreateSlotModalOpen(false);
      mutate();
      showToast(t('slotCreated'), 'success');
    } catch {
      showToast(t('failedToCreateSlot'), 'error');
    } finally {
      setSlotSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (error || !system) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          {t('failedToLoadSystems')}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center space-x-2 text-sm text-gray-500">
        <Link href={`/${params.locale}/dashboard/systems`} className="hover:text-blue-600">
          {t('title')}
        </Link>
        <span>/</span>
        <span className="text-gray-900">{system.acronym}</span>
      </div>

      {/* System Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {system.acronym} — {system.fullName}
          </h1>
          <p className="text-sm text-gray-500 mt-1">/{system.slug}</p>
        </div>
        <button
          onClick={startSystemEdit}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          {t('editSystem')}
        </button>
      </div>

      {/* System Details Card */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <dt className="text-xs font-medium text-gray-500 uppercase">{t('acronym')}</dt>
            <dd className="mt-1 text-sm text-gray-900">{system.acronym}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 uppercase">{t('fullName')}</dt>
            <dd className="mt-1 text-sm text-gray-900">{system.fullName}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 uppercase">{t('slug')}</dt>
            <dd className="mt-1 text-sm text-gray-900">{system.slug}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 uppercase">{t('systemUrl')}</dt>
            <dd className="mt-1 text-sm text-gray-900">{system.systemUrl || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 uppercase">{t('iconKey')}</dt>
            <dd className="mt-1 text-sm text-gray-900">{system.iconKey || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 uppercase">{t('menuOrder')}</dt>
            <dd className="mt-1 text-sm text-gray-900">{system.menuOrder}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 uppercase">{t('menuEnabled')}</dt>
            <dd className="mt-1">
              <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                system.menuEnabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
              }`}>
                {system.menuEnabled ? t('enabled') : t('disabled')}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 uppercase">{t('pageEnabled')}</dt>
            <dd className="mt-1">
              <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                system.pageEnabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
              }`}>
                {system.pageEnabled ? t('enabled') : t('disabled')}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 uppercase">{t('slotId')}</dt>
            <dd className="mt-1 text-sm text-gray-900">{system.slotId || '—'}</dd>
          </div>
        </div>
        {system.description && (
          <div className="mt-4">
            <dt className="text-xs font-medium text-gray-500 uppercase">{t('description')}</dt>
            <dd className="mt-1 text-sm text-gray-900">{system.description}</dd>
          </div>
        )}
        {system.menuDescription && (
          <div className="mt-4">
            <dt className="text-xs font-medium text-gray-500 uppercase">{t('menuDescription')}</dt>
            <dd className="mt-1 text-sm text-gray-900">{system.menuDescription}</dd>
          </div>
        )}
      </div>

      {/* Navigation Items Section (Database) */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">{t('navItems')} <span className="text-sm font-normal text-gray-500">({t('databaseSource')})</span></h2>
        <button
          onClick={openCreateNavItem}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          {t('addNavItem')}
        </button>
      </div>

      {dbNavItems.length === 0 ? (
        <div className="text-center py-8 text-gray-500 bg-white shadow rounded-lg">
          {t('noNavItems')}
        </div>
      ) : (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('navItemOrder')}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('navItemTitle')}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('navItemSection')}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('navItemHref')}
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('navItemExternal')}
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('navItemEnabled')}
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {dbNavItems
                .sort((a, b) => a.displayOrder - b.displayOrder)
                .map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-500">{item.displayOrder}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.title}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{item.section || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-700 max-w-xs truncate">{item.href}</td>
                    <td className="px-4 py-3 text-sm text-center">
                      {item.isExternal ? '✓' : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-center">
                      <button
                        onClick={() => handleToggleNavItem(item)}
                        className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                          item.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {item.enabled ? t('enabled') : t('disabled')}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-sm text-right space-x-2">
                      <button
                        onClick={() => openEditNavItem(item)}
                        className="text-blue-600 hover:text-blue-800 text-xs font-medium"
                      >
                        {t('edit')}
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(item.id!)}
                        className="text-red-600 hover:text-red-800 text-xs font-medium"
                      >
                        {t('delete')}
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CMS Navigation Items Section (Read-only) */}
      {system.slotId ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">{t('cmsNavItems')} <span className="text-sm font-normal text-gray-500">({t('cmsSource')})</span></h2>
          </div>
          <p className="text-sm text-gray-500">{t('cmsNavItemsDescription')}</p>
          {cmsNavItems.length === 0 ? (
            <div className="text-center py-6 text-gray-400 bg-purple-50 border border-purple-100 rounded-lg">
              {t('noNavItems')}
            </div>
          ) : (
            <div className="bg-purple-50 border border-purple-100 shadow rounded-lg overflow-hidden">
              <table className="min-w-full divide-y divide-purple-200">
                <thead className="bg-purple-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-purple-700 uppercase tracking-wider">
                      {t('navItemOrder')}
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-purple-700 uppercase tracking-wider">
                      {t('navItemTitle')}
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-purple-700 uppercase tracking-wider">
                      {t('navItemSection')}
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-purple-700 uppercase tracking-wider">
                      {t('navItemHref')}
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-purple-700 uppercase tracking-wider">
                      {t('navItemExternal')}
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-purple-700 uppercase tracking-wider">
                      {t('navItemIconKey')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-purple-50 divide-y divide-purple-100">
                  {cmsNavItems
                    .sort((a, b) => a.displayOrder - b.displayOrder)
                    .map((item, idx) => (
                      <tr key={`cms-${idx}`} className="hover:bg-purple-100/50">
                        <td className="px-4 py-3 text-sm text-purple-600">{item.displayOrder}</td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.title}</td>
                        <td className="px-4 py-3 text-sm text-purple-600">{item.section || '—'}</td>
                        <td className="px-4 py-3 text-sm text-gray-700 max-w-xs truncate">{item.href}</td>
                        <td className="px-4 py-3 text-sm text-center">
                          {item.isExternal ? '✓' : '—'}
                        </td>
                        <td className="px-4 py-3 text-sm text-center text-gray-600">
                          {item.iconKey || '—'}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900">{t('cmsNavItems')}</h2>
          <div className="text-center py-6 text-gray-400 bg-gray-50 border border-gray-200 rounded-lg">
            {t('noCmsSlot')}
          </div>
          <button
            onClick={() => {
              setSlotForm({ slotId: `${system.slug}-nav-cards`, sourceId: '', templateId: 'info_system_nav_card' });
              setCreateSlotModalOpen(true);
            }}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
          >
            {t('createSlotFromTemplate')}
          </button>
        </div>
      )}

      {/* System Edit Modal */}
      {systemEditing && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('editSystem')}</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('acronym')} *</label>
                    <input
                      type="text"
                      value={systemForm.acronym || ''}
                      onChange={(e) => setSystemForm({ ...systemForm, acronym: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('slug')} *</label>
                    <input
                      type="text"
                      value={systemForm.slug || ''}
                      onChange={(e) => setSystemForm({ ...systemForm, slug: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('fullName')} *</label>
                  <input
                    type="text"
                    value={systemForm.fullName || ''}
                    onChange={(e) => setSystemForm({ ...systemForm, fullName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('description')}</label>
                  <textarea
                    value={systemForm.description || ''}
                    onChange={(e) => setSystemForm({ ...systemForm, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('systemUrl')}</label>
                    <input
                      type="text"
                      value={systemForm.systemUrl || ''}
                      onChange={(e) => setSystemForm({ ...systemForm, systemUrl: e.target.value })}
                      placeholder="https://example.com or /relative-path"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('logoSrc')}</label>
                    <input
                      type="text"
                      value={systemForm.logoSrc || ''}
                      onChange={(e) => setSystemForm({ ...systemForm, logoSrc: e.target.value })}
                      placeholder="/images/logos/logo.png or https://..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('iconKey')}</label>
                    <input
                      type="text"
                      value={systemForm.iconKey || ''}
                      onChange={(e) => setSystemForm({ ...systemForm, iconKey: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('menuOrder')}</label>
                    <input
                      type="number"
                      min={0}
                      value={systemForm.menuOrder ?? 0}
                      onChange={(e) => setSystemForm({ ...systemForm, menuOrder: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('menuDescription')}</label>
                  <textarea
                    value={systemForm.menuDescription || ''}
                    onChange={(e) => setSystemForm({ ...systemForm, menuDescription: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('slotId')}</label>
                  <input
                    type="text"
                    value={systemForm.slotId || ''}
                    onChange={(e) => setSystemForm({ ...systemForm, slotId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <p className="mt-1 text-xs text-gray-500">{t('slotIdHelp')}</p>
                </div>

                <div className="flex items-center space-x-6">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={systemForm.menuEnabled ?? true}
                      onChange={(e) => setSystemForm({ ...systemForm, menuEnabled: e.target.checked })}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{t('menuEnabled')}</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={systemForm.pageEnabled ?? true}
                      onChange={(e) => setSystemForm({ ...systemForm, pageEnabled: e.target.checked })}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{t('pageEnabled')}</span>
                  </label>
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setSystemEditing(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    onClick={handleSystemSave}
                    disabled={systemSubmitting}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {systemSubmitting ? '...' : t('save')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Nav Item Create/Edit Modal */}
      {navModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                {editingNavItem ? t('editNavItem') : t('addNavItem')}
              </h2>
              <form onSubmit={handleNavItemSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('navItemTitle')} *</label>
                  <input
                    type="text"
                    required
                    value={navForm.title || ''}
                    onChange={(e) => setNavForm({ ...navForm, title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('navItemDescription')}</label>
                  <textarea
                    value={navForm.description || ''}
                    onChange={(e) => setNavForm({ ...navForm, description: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('navItemHref')} *</label>
                  <input
                    type="text"
                    required
                    value={navForm.href || ''}
                    onChange={(e) => setNavForm({ ...navForm, href: e.target.value })}
                    placeholder="https://example.com or /relative-path"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('navItemIconKey')}</label>
                    <input
                      type="text"
                      value={navForm.iconKey || ''}
                      onChange={(e) => setNavForm({ ...navForm, iconKey: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('navItemOrder')}</label>
                    <input
                      type="number"
                      min={0}
                      value={navForm.displayOrder ?? 0}
                      onChange={(e) => setNavForm({ ...navForm, displayOrder: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('navItemSection')}</label>
                  <input
                    type="text"
                    value={navForm.section || ''}
                    onChange={(e) => setNavForm({ ...navForm, section: e.target.value || null })}
                    placeholder={t('navItemSectionPlaceholder')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <p className="mt-1 text-xs text-gray-500">{t('navItemSectionHelp')}</p>
                </div>

                <div className="flex items-center space-x-6">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={navForm.isExternal ?? false}
                      onChange={(e) => setNavForm({ ...navForm, isExternal: e.target.checked })}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{t('navItemExternal')}</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={navForm.enabled ?? true}
                      onChange={(e) => setNavForm({ ...navForm, enabled: e.target.checked })}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{t('navItemEnabled')}</span>
                  </label>
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setNavModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={navSubmitting}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {navSubmitting ? '...' : t('save')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-sm w-full mx-4 p-6">
            <p className="text-sm text-gray-700 mb-4">{t('deleteNavItemConfirm')}</p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              >
                {t('cancel')}
              </button>
              <button
                onClick={() => handleDeleteNavItem(deleteConfirmId)}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
              >
                {t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Slot from Template Modal */}
      {createSlotModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('createSlotFromTemplate')}</h2>
            <p className="text-sm text-gray-500 mb-4">{t('createSlotFromTemplateHint')}</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('slotId')} *</label>
                <input
                  type="text"
                  value={slotForm.slotId}
                  onChange={(e) => setSlotForm({ ...slotForm, slotId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g. siaf-nav-cards"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('cmsSource')} *</label>
                <select
                  value={slotForm.sourceId}
                  onChange={(e) => setSlotForm({ ...slotForm, sourceId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">{t('selectSource')}</option>
                  {cmsSources?.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('template')}</label>
                <select
                  value={slotForm.templateId}
                  onChange={(e) => setSlotForm({ ...slotForm, templateId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                >
                  {templates?.map((t) => (
                    <option key={t.id} value={t.id}>{t.label} ({t.contentType})</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end space-x-3 pt-4 border-t mt-4">
              <button
                type="button"
                onClick={() => setCreateSlotModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={handleCreateSlotFromTemplate}
                disabled={slotSubmitting || !slotForm.slotId || !slotForm.sourceId}
                className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700 disabled:opacity-50"
              >
                {slotSubmitting ? '...' : t('createSlot')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}