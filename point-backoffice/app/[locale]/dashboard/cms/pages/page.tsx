'use client';

import { useState, useCallback, useEffect } from 'react';
import useSWR from 'swr';
import { useTranslations } from 'next-intl';
import { cmsAdminApi, CmsPage, CmsSlot, CmsSlotResponse, FieldMappingEntry } from '@/lib/api';
import { Toast } from '@/components/Toast';
import { useToast } from '@/hooks/useToast';
import CmsPagePreviewPanel from '@/components/CmsPagePreviewPanel';

const emptyPage: CmsPage = {
  slug: '',
  pageTitle: '',
  slotId: '',
  itemId: null,
  sourceUrl: null,
  navLabel: null,
  navOrder: 0,
  navEnabled: false,
  enabled: true,
};

const PAGE_SIZE = 10;

/** Slug prefix matching the dynamic route in point-web: src/pages/dgt/[slug].tsx */
const DGT_SLUG_PREFIX = 'dgt/';

export default function CmsPagesAdminPage() {
  const t = useTranslations('cmsPages');
  const tc = useTranslations('common');
  const { toast, showToast, hideToast } = useToast();
  const { data: pages, error, isLoading, mutate } = useSWR('cms-pages-admin', cmsAdminApi.getPages);

  // Dropdown label settings
  const { data: settings, mutate: mutateSettings } = useSWR('cms-settings', cmsAdminApi.getSettings);
  const [dropdownPt, setDropdownPt] = useState('');
  const [dropdownEn, setDropdownEn] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsInitialized, setSettingsInitialized] = useState(false);

  // Initialize local state from fetched settings
  useEffect(() => {
    if (settings && !settingsInitialized) {
      setDropdownPt(settings.find(s => s.locale === 'pt')?.value ?? '');
      setDropdownEn(settings.find(s => s.locale === 'en')?.value ?? '');
      setSettingsInitialized(true);
    }
  }, [settings, settingsInitialized]);

  const [editing, setEditing] = useState<CmsPage | null>(null);
  const [form, setForm] = useState<CmsPage>(emptyPage);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Preview state
  const [previewData, setPreviewData] = useState<CmsSlotResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const [previewExpanded, setPreviewExpanded] = useState(false);

  // Browser state
  const { data: sources } = useSWR('cms-sources-for-browser', cmsAdminApi.getSources);
  const { data: slots, mutate: mutateSlots } = useSWR<CmsSlot[]>('cms-slots-for-pages', cmsAdminApi.getSlots);
  const [selectedSourceId, setSelectedSourceId] = useState<string>('');
  const [selectedContentType, setSelectedContentType] = useState<string>('');
  const [browserPage, setBrowserPage] = useState(0);
  const [browserItems, setBrowserItems] = useState<Record<string, unknown>[]>([]);
  const [browserTotal, setBrowserTotal] = useState(0);
  const [browserLoading, setBrowserLoading] = useState(false);
  const [browserError, setBrowserError] = useState(false);
  const [browserFetched, setBrowserFetched] = useState(false);

  const { data: contentTypes } = useSWR(
    selectedSourceId ? `cms-source-resource-types-${selectedSourceId}` : null,
    () => cmsAdminApi.getSourceResourceTypes(selectedSourceId),
  );

  const handleBrowse = useCallback(async (page: number = browserPage) => {
    if (!selectedSourceId || !selectedContentType) return;
    setBrowserLoading(true);
    setBrowserError(false);
    try {
      const result = await cmsAdminApi.browseContent(
        selectedSourceId,
        selectedContentType,
        page,
        PAGE_SIZE,
      );
      setBrowserItems(result.items);
      setBrowserTotal(result.total);
      if (result.error) {
        setBrowserError(true);
      }
      setBrowserFetched(true);
    } catch {
      setBrowserError(true);
      setBrowserItems([]);
      setBrowserTotal(0);
    } finally {
      setBrowserLoading(false);
    }
  }, [selectedSourceId, selectedContentType, browserPage]);

  const resetPreview = () => {
    setPreviewData(null);
    setPreviewLoading(false);
    setPreviewError(false);
    setPreviewExpanded(false);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyPage });
    resetPreview();
    setModalOpen(true);
  };

  const openCreateFromItem = async (item: Record<string, unknown>) => {
    const attributes = (item as Record<string, Record<string, unknown>>).attributes ?? {};
    const title = String(attributes.title ?? '');
    const pathAlias = String(
      (attributes as Record<string, Record<string, string>>).path?.alias ?? '',
    );
    const drupalItemId = String((item as Record<string, unknown>).id ?? '');
    const suggestedSlotId = selectedContentType
      ? 'dgt-' + selectedContentType.split('/')[1]
      : '';
    let resolvedSlotId = suggestedSlotId;

    const existingSlot = slots?.find((s) => s.slotId === suggestedSlotId);
    if (!existingSlot && suggestedSlotId && selectedSourceId) {
      try {
        // Default field mapping includes imageUrl so images are fetched from Drupal
        // via ?include=field_image. The backend gracefully handles content types that
        // lack field_image (HTTP 400 fallback retries without the include parameter).
        const defaultFieldMapping: Record<string, FieldMappingEntry> = {
          title: { source: 'attributes.title', type: 'text' },
          body: { source: 'attributes.body.value', type: 'html' },
          imageUrl: { source: 'relationships.field_image', type: 'image' },
        };
        const newSlot = await cmsAdminApi.createSlot({
          slotId: suggestedSlotId,
          label: `DGT ${selectedContentType.split('/')[1]}`,
          source: { id: selectedSourceId },
          contentType: selectedContentType,
          fieldMapping: defaultFieldMapping,
          filterPublished: true,
          cacheTtlSeconds: 600,
          rendererHint: 'generic-list',
          langcodeStrategy: 'none',
          enabled: true,
        });
        await mutateSlots(
          (current) => (current ? [...current, newSlot] : [newSlot]),
          false,
        );
        showToast(t('slotAutoCreated'), 'success');
      } catch {
        showToast(t('slotAutoCreateFailed'), 'error');
        resolvedSlotId = '';
      }
    }

    const selectedSource = sources?.find((s) => s.id === selectedSourceId);
    const drupalBase = selectedSource?.baseUrl?.replace(/\/jsonapi\/?$/, '');
    const computedSourceUrl =
      drupalBase && pathAlias
        ? drupalBase + (pathAlias.startsWith('/') ? pathAlias : '/' + pathAlias)
        : null;

    setEditing(null);
    setForm({
      ...emptyPage,
      pageTitle: title,
      slug: pathAlias
        ? (pathAlias.replace(/^\//, '').startsWith(DGT_SLUG_PREFIX)
            ? pathAlias.replace(/^\//, '')
            : DGT_SLUG_PREFIX + pathAlias.replace(/^\//, ''))
        : '',
      slotId: resolvedSlotId,
      itemId: drupalItemId || null,
      sourceUrl: computedSourceUrl,
      navLabel: title,
      navEnabled: true,
      enabled: true,
    });
    setModalOpen(true);
    resetPreview();
  };

  const openEdit = (page: CmsPage) => {
    setEditing(page);
    setForm({ ...page });
    resetPreview();
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing?.id) {
        await cmsAdminApi.updatePage(editing.id, form);
      } else {
        await cmsAdminApi.createPage(form);
      }
      mutate();
      setModalOpen(false);
    } catch (err) {
      console.error('Error saving CMS page:', err);
      showToast(t('failedToSavePage'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await cmsAdminApi.deletePage(id);
      mutate();
      setDeleteConfirmId(null);
    } catch (err) {
      console.error('Error deleting CMS page:', err);
      showToast(t('failedToDeletePage'), 'error');
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      await cmsAdminApi.updateSettings([
        { key: 'contentDropdownLabel', locale: 'pt', value: dropdownPt || null },
        { key: 'contentDropdownLabel', locale: 'en', value: dropdownEn || null },
      ]);
      mutateSettings();
      showToast(t('settingsSaved'), 'success');
    } catch (err) {
      console.error('Error saving settings:', err);
      showToast(t('failedToSaveSettings'), 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const updateField = <K extends keyof CmsPage>(key: K, value: CmsPage[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handlePreview = useCallback(async () => {
    if (!form.slotId || !form.itemId) return;
    const slot = slots?.find((s) => s.slotId === form.slotId);
    if (!slot?.id) return;

    setPreviewLoading(true);
    setPreviewError(false);
    setPreviewExpanded(true);
    try {
      const response = await cmsAdminApi.previewSlotItem(slot.id, form.itemId);
      setPreviewData(response);
    } catch {
      setPreviewError(true);
      setPreviewData(null);
    } finally {
      setPreviewLoading(false);
    }
  }, [form.slotId, form.itemId, slots]);

  const totalPages = Math.max(1, Math.ceil(browserTotal / PAGE_SIZE));

  return (
    <div className="p-6 space-y-6">
      {toast.visible && (
        <Toast toast={toast} onClose={hideToast} />
      )}

      {/* Dropdown Label Settings */}
      <div className="border border-gray-200 rounded-lg shadow-sm">
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">{t('dropdownLabel')}</h2>
          <p className="text-sm text-gray-500 mt-1">{t('dropdownLabelSubtitle')}</p>
        </div>
        <div className="px-6 py-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                PT {t('dropdownLabel')}
              </label>
              <input
                type="text"
                value={dropdownPt}
                onChange={(e) => setDropdownPt(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700"
                placeholder="Conteudo"
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                EN {t('dropdownLabel')}
              </label>
              <input
                type="text"
                value={dropdownEn}
                onChange={(e) => setDropdownEn(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700"
                placeholder="Content"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={handleSaveSettings}
                disabled={savingSettings}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {savingSettings ? tc('saving') : tc('save')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Pages Management Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('subtitle')}</p>
        </div>
        <button
          onClick={openCreate}
          className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          {t('createPage')}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {t('failedToLoadPages')}
        </div>
      )}

      {isLoading ? (
        <div className="text-sm text-gray-500">{tc('loading')}</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('slug')}</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('pageTitle')}</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('slotId')}</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('navLabel')}</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">{t('navOrder')}</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">{t('navEnabled')}</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">{t('enabled')}</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">{tc('actions')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {(!pages || pages.length === 0) ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-gray-400">
                    {t('noPages')}
                  </td>
                </tr>
              ) : (
                pages.map((page) => (
                  <tr key={page.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs text-blue-700">{page.slug}</span>
                        {page.sourceUrl && (
                          <a
                            href={page.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={t('viewSource')}
                            className="text-gray-400 hover:text-blue-600 transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                              <path d="M12.232 4.232a2.5 2.5 0 0 1 3.536 3.536l-1.225 1.224a.75.75 0 0 0 1.061 1.06l1.224-1.224a4 4 0 0 0-5.656-5.656l-3 3a4 4 0 0 0 .225 5.865.75.75 0 0 0 .977-1.138 2.5 2.5 0 0 1-.142-3.667l3-3Z" />
                              <path d="M11.603 7.963a.75.75 0 0 0-.977 1.138 2.5 2.5 0 0 1 .142 3.667l-3 3a2.5 2.5 0 0 1-3.536-3.536l1.225-1.224a.75.75 0 0 0-1.061-1.06l-1.224 1.224a4 4 0 1 0 5.656 5.656l3-3a4 4 0 0 0-.225-5.865Z" />
                            </svg>
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">{page.pageTitle}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">{page.slotId}</td>
                    <td className="px-4 py-3 text-gray-700">{page.navLabel ?? '\u2014'}</td>
                    <td className="px-4 py-3 text-center text-gray-700">{page.navOrder}</td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge active={page.navEnabled} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge active={page.enabled} />
                    </td>
                    <td className="px-4 py-3 text-center space-x-2">
                      <button
                        onClick={() => openEdit(page)}
                        className="text-blue-600 hover:text-blue-800 font-medium text-xs"
                      >
                        {tc('edit')}
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(page.id!)}
                        className="text-red-600 hover:text-red-800 font-medium text-xs"
                      >
                        {tc('delete')}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Content Browser Section */}
      <div className="border border-gray-200 rounded-lg shadow-sm">
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">{t('browserTitle')}</h2>
          <p className="text-sm text-gray-500 mt-1">{t('browserSubtitle')}</p>
        </div>
        <div className="px-6 py-4 space-y-4">
          {/* Source & Content Type selectors */}
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('selectSource')}
              </label>
              <select
                value={selectedSourceId}
                onChange={(e) => {
                  setSelectedSourceId(e.target.value);
                  setSelectedContentType('');
                  setBrowserFetched(false);
                  setBrowserItems([]);
                  setBrowserTotal(0);
                }}
                className="text-gray-700 w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('selectSource')}</option>
                {sources?.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.name ?? source.baseUrl}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('selectContentType')}
              </label>
              <select
                value={selectedContentType}
                onChange={(e) => {
                  setSelectedContentType(e.target.value);
                  setBrowserFetched(false);
                  setBrowserItems([]);
                  setBrowserTotal(0);
                }}
                disabled={!selectedSourceId}
                className="text-gray-700 w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-400"
              >
                <option value="">{t('noContentTypes')}</option>
                {contentTypes?.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={() => handleBrowse()}
              disabled={!selectedSourceId || !selectedContentType || browserLoading}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {browserLoading ? t('browsing') : t('browse')}
            </button>
          </div>

          {/* Browser results */}
          {browserError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
              {t('failedToBrowse')}
            </div>
          )}

          {browserFetched && browserItems.length === 0 && !browserError && (
            <div className="text-center text-gray-400 text-sm py-4">{t('noItems')}</div>
          )}

          {browserItems.length > 0 && (
            <>
              <div className="text-xs text-gray-500">
                {t('showingItems')
                  .replace('{count}', String(browserItems.length))
                  .replace('{total}', String(browserTotal))}
              </div>
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">{t('itemTitle')}</th>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">{t('itemType')}</th>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">{t('itemStatus')}</th>
                      <th className="px-4 py-3 text-center font-medium text-gray-600">{tc('actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {browserItems.map((item, idx) => {
                      const attributes = (item as Record<string, Record<string, unknown>>).attributes ?? {};
                      const title = String(attributes.title ?? '\u2014');
                      const type = String((item as Record<string, unknown>).type ?? '');
                      const status = attributes.status === true || attributes.status === '1';
                      return (
                        <tr key={idx} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 font-medium text-gray-900">{title}</td>
                          <td className="px-4 py-3 font-mono text-xs text-gray-600">{type}</td>
                          <td className="px-4 py-3 text-center">
                            <StatusBadge active={status} />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              onClick={() => openCreateFromItem(item)}
                              className="text-indigo-600 hover:text-indigo-800 font-medium text-xs"
                            >
                              {t('createPageFromItem')}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {browserTotal > PAGE_SIZE && (
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => {
                      const newPage = Math.max(0, browserPage - 1);
                      setBrowserPage(newPage);
                      handleBrowse(newPage);
                    }}
                    disabled={browserPage === 0}
                    className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {t('previous')}
                  </button>
                  <span className="text-sm text-gray-600">
                    {t('pageOf')
                      .replace('{current}', String(browserPage + 1))
                      .replace('{total}', String(totalPages))}
                  </span>
                  <button
                    onClick={() => {
                      const newPage = Math.min(totalPages - 1, browserPage + 1);
                      setBrowserPage(newPage);
                      handleBrowse(newPage);
                    }}
                    disabled={browserPage >= totalPages - 1}
                    className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {t('next')}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <Modal
          title={editing ? t('editPage') : t('createPage')}
          onClose={() => setModalOpen(false)}
          wide={previewExpanded}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label={t('slug')} required>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => updateField('slug', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700"
                placeholder="dgt/quem-somos"
                required
              />
            </FormField>

            <FormField label={t('pageTitle')} required>
              <input
                type="text"
                value={form.pageTitle}
                onChange={(e) => updateField('pageTitle', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700"
                required
              />
            </FormField>

            <FormField label={t('slotId')} required>
              <select
                value={form.slotId}
                onChange={(e) => updateField('slotId', e.target.value)}
                className="text-gray-700 w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">{t('selectSlot') || '\u2014 Select a slot \u2014'}</option>
                {slots?.map((slot) => (
                  <option key={slot.slotId} value={slot.slotId}>
                    {slot.slotId}
                  </option>
                ))}
              </select>
            </FormField>

            {form.itemId && (
              <FormField label="Item ID">
                <input
                  type="text"
                  value={form.itemId}
                  readOnly
                  className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm bg-gray-50 text-gray-500 font-mono"
                />
              </FormField>
            )}

            <FormField label={t('navLabel')}>
              <input
                type="text"
                value={form.navLabel ?? ''}
                onChange={(e) => updateField('navLabel', e.target.value || null)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700"
              />
            </FormField>

            <FormField label={t('navOrder')}>
              <input
                type="number"
                value={form.navOrder}
                onChange={(e) => updateField('navOrder', Number(e.target.value))}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700"
                min={0}
              />
            </FormField>

            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.navEnabled}
                  onChange={(e) => updateField('navEnabled', e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                {t('navEnabled')}
              </label>

              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => updateField('enabled', e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                {t('enabled')}
              </label>
            </div>

            {/* Preview Section */}
            {form.slotId && form.itemId && (
              <div className="border border-gray-200 rounded-lg">
                <button
                  type="button"
                  onClick={previewExpanded ? () => setPreviewExpanded(false) : handlePreview}
                  disabled={previewLoading}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
                >
                  <span className="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-gray-500">
                      <path d="M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
                      <path fillRule="evenodd" d="M.664 10.59a1.651 1.651 0 0 1 0-1.186A10.004 10.004 0 0 1 10 3c4.257 0 7.893 2.66 9.336 6.41.147.381.146.804 0 1.186A10.004 10.004 0 0 1 10 17c-4.257 0-7.893-2.66-9.336-6.41ZM14 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" clipRule="evenodd" />
                    </svg>
                    {t('previewContent')}
                  </span>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className={`w-4 h-4 text-gray-400 transition-transform ${previewExpanded ? 'rotate-180' : ''}`}
                  >
                    <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                  </svg>
                </button>
                {previewExpanded && (
                  <div className="px-4 py-3 border-t border-gray-200">
                    {previewLoading && (
                      <div className="text-sm text-gray-500 animate-pulse">{t('previewLoading')}</div>
                    )}
                    {previewError && (
                      <div className="text-sm text-red-600">{t('previewError')}</div>
                    )}
                    {previewData && (
                      <CmsPagePreviewPanel
                        items={previewData.items}
                        fieldMapping={slots?.find((s) => s.slotId === form.slotId)?.fieldMapping ?? {}}
                        noContentLabel={t('previewNoContent')}
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                {tc('cancel')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? tc('saving') : tc('save')}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <Modal title={tc('confirmDelete')} onClose={() => setDeleteConfirmId(null)}>
          <p className="text-sm text-gray-700 mb-4">{t('deleteConfirm')}</p>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setDeleteConfirmId(null)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              {tc('cancel')}
            </button>
            <button
              onClick={() => handleDelete(deleteConfirmId)}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
            >
              {tc('delete')}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
        active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'
      }`}
    >
      {active ? '\u2713' : '\u2014'}
    </span>
  );
}

function FormField({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {children}
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className={`bg-white rounded-lg shadow-xl w-full mx-4 max-h-[90vh] overflow-y-auto ${wide ? 'max-w-2xl' : 'max-w-lg'}`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none"
            aria-label="Close"
          >
            {'\u00d7'}
          </button>
        </div>
        <div className="px-6 py-4">{children}</div>
      </div>
    </div>
  );
}
