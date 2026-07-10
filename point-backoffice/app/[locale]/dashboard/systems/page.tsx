'use client';

import { useState, useMemo } from 'react';
import useSWR from 'swr';
import { useTranslations } from 'next-intl';
import { infoSystemsAdminApi, InfoSystemDto, InfoSystemDetailDto, cmsAdminApi, CmsSlot } from '@/lib/api';
import { Toast } from '@/components/Toast';
import { useToast } from '@/hooks/useToast';
import Link from 'next/link';

const emptySystem: Partial<InfoSystemDetailDto> = {
  slug: '',
  acronym: '',
  fullName: '',
  description: '',
  systemUrl: '',
  logoSrc: '',
  iconKey: '',
  menuDescription: '',
  menuOrder: 0,
  menuEnabled: true,
  pageEnabled: true,
  slotId: '',
  navItems: [],
};

export default function InfoSystemsPage() {
  const t = useTranslations('infoSystems');
  const tc = useTranslations('common');
  const { toast, showToast, hideToast } = useToast();

  const { data: systems, error, isLoading, mutate } = useSWR<InfoSystemDto[]>(
    'info-systems-admin',
    infoSystemsAdminApi.getSystems,
  );

  const { data: allSlots } = useSWR<CmsSlot[]>('cms-slots-nav-cards', cmsAdminApi.getSlots);
  const navCardSlots = useMemo(
    () => (allSlots ?? []).filter((s) => s.contentType?.includes('nav_card')),
    [allSlots],
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InfoSystemDetailDto | null>(null);
  const [form, setForm] = useState<Partial<InfoSystemDetailDto>>(emptySystem);
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditing(null);
    setForm({ ...emptySystem });
    setModalOpen(true);
  };

  const openEditModal = async (system: InfoSystemDto) => {
    try {
      const detail = await infoSystemsAdminApi.getSystem(system.id);
      setEditing(detail);
      setForm({
        slug: detail.slug,
        acronym: detail.acronym,
        fullName: detail.fullName,
        description: detail.description,
        systemUrl: detail.systemUrl,
        logoSrc: detail.logoSrc,
        iconKey: detail.iconKey,
        menuDescription: detail.menuDescription,
        menuOrder: detail.menuOrder,
        menuEnabled: detail.menuEnabled,
        pageEnabled: detail.pageEnabled,
        slotId: detail.slotId,
      });
      setModalOpen(true);
    } catch {
      showToast(t('failedToLoadSystems'), 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await infoSystemsAdminApi.updateSystem(editing.id, form);
        showToast(t('reorderSuccess'), 'success');
      } else {
        await infoSystemsAdminApi.createSystem(form);
        showToast(t('reorderSuccess'), 'success');
      }
      setModalOpen(false);
      mutate();
    } catch {
      showToast(t('failedToSaveSystem'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await infoSystemsAdminApi.deleteSystem(id);
      setDeleteConfirmId(null);
      mutate();
    } catch {
      showToast(t('failedToDeleteSystem'), 'error');
    }
  };

  const handleToggleMenuEnabled = async (system: InfoSystemDto) => {
    try {
      const detail = await infoSystemsAdminApi.getSystem(system.id);
      await infoSystemsAdminApi.updateSystem(system.id, {
        ...detail,
        menuEnabled: !detail.menuEnabled,
      });
      mutate();
    } catch {
      showToast(t('failedToSaveSystem'), 'error');
    }
  };

  const handleTogglePageEnabled = async (system: InfoSystemDto) => {
    try {
      const detail = await infoSystemsAdminApi.getSystem(system.id);
      await infoSystemsAdminApi.updateSystem(system.id, {
        ...detail,
        pageEnabled: !detail.pageEnabled,
      });
      mutate();
    } catch {
      showToast(t('failedToSaveSystem'), 'error');
    }
  };

  if (error) {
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('subtitle')}</p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          {t('createSystem')}
        </button>
      </div>

      {/* Systems Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : !systems || systems.length === 0 ? (
        <div className="text-center py-12 text-gray-500">{t('noSystems')}</div>
      ) : (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('menuOrder')}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('acronym')}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('fullName')}
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('menuEnabled')}
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('pageEnabled')}
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {systems
                .sort((a, b) => a.menuOrder - b.menuOrder)
                .map((system) => (
                  <tr key={system.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-500">{system.menuOrder}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{system.acronym}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{system.fullName}</td>
                    <td className="px-4 py-3 text-sm text-center">
                      <button
                        onClick={() => handleToggleMenuEnabled(system)}
                        className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                          system.menuEnabled
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {system.menuEnabled ? t('enabled') : t('disabled')}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-sm text-center">
                      <button
                        onClick={() => handleTogglePageEnabled(system)}
                        className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                          system.pageEnabled
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {system.pageEnabled ? t('enabled') : t('disabled')}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-sm text-right space-x-2">
                      <button
                        onClick={() => openEditModal(system)}
                        className="text-gray-600 hover:text-gray-800 text-xs font-medium"
                      >
                        {t('edit')}
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(system.id)}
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

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                {editing ? t('editSystem') : t('createSystem')}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('acronym')} *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.acronym || ''}
                      onChange={(e) => setForm({ ...form, acronym: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('slug')} *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.slug || ''}
                      onChange={(e) => setForm({ ...form, slug: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('fullName')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName || ''}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('description')}
                  </label>
                  <textarea
                    value={form.description || ''}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('systemUrl')}
                    </label>
                    <input
                      type="text"
                      value={form.systemUrl || ''}
                      onChange={(e) => setForm({ ...form, systemUrl: e.target.value })}
                      placeholder="https://example.com or /relative-path"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('logoSrc')}
                    </label>
                    <input
                      type="text"
                      value={form.logoSrc || ''}
                      onChange={(e) => setForm({ ...form, logoSrc: e.target.value })}
                      placeholder="/images/logos/logo.png or https://..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('iconKey')}
                    </label>
                    <input
                      type="text"
                      value={form.iconKey || ''}
                      onChange={(e) => setForm({ ...form, iconKey: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('menuOrder')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.menuOrder ?? 0}
                      onChange={(e) => setForm({ ...form, menuOrder: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('menuDescription')}
                  </label>
                  <textarea
                    value={form.menuDescription || ''}
                    onChange={(e) => setForm({ ...form, menuDescription: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('slotId')}
                  </label>
                  <select
                    value={form.slotId || ''}
                    onChange={(e) => setForm({ ...form, slotId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">{t('selectSlot')}</option>
                    {navCardSlots.length > 0 ? (
                      navCardSlots.map((slot) => (
                        <option key={slot.id} value={slot.slotId}>
                          {slot.label} ({slot.slotId})
                        </option>
                      ))
                    ) : (
                      <option disabled value="">
                        {t('noNavCardsSlots')}
                      </option>
                    )}
                  </select>
                  <p className="mt-1 text-xs text-gray-500">{t('slotIdHelp')}</p>
                </div>

                <div className="flex items-center space-x-6">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={form.menuEnabled ?? true}
                      onChange={(e) => setForm({ ...form, menuEnabled: e.target.checked })}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{t('menuEnabled')}</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={form.pageEnabled ?? true}
                      onChange={(e) => setForm({ ...form, pageEnabled: e.target.checked })}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{t('pageEnabled')}</span>
                  </label>
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {submitting ? '...' : t('save')}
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
            <p className="text-sm text-gray-700 mb-4">{t('deleteConfirm')}</p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              >
                {t('cancel')}
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
              >
                {t('delete')}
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