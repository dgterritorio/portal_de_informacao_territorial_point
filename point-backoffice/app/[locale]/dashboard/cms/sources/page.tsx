'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { useTranslations } from 'next-intl';
import { cmsAdminApi, CmsSource } from '@/lib/api';
import { Toast } from '@/components/Toast';
import { useToast } from '@/hooks/useToast';

const emptySrc: CmsSource = { name: '', type: 'DRUPAL_JSONAPI', baseUrl: '', authType: 'NONE', enabled: true };

export default function CmsSourcesPage() {
  const t = useTranslations('cmsAdmin');
  const tc = useTranslations('common');
  const { toast, showToast, hideToast } = useToast();
  const { data: sources, error, isLoading, mutate } = useSWR('cms-sources', cmsAdminApi.getSources);
  const [editing, setEditing] = useState<CmsSource | null>(null);
  const [form, setForm] = useState<CmsSource>(emptySrc);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [testResults, setTestResults] = useState<Record<string, { status: string; message: string }>>({});

  const openCreate = () => { setEditing(null); setForm({ ...emptySrc }); setModalOpen(true); };
  const openEdit = (s: CmsSource) => { setEditing(s); setForm({ ...s }); setModalOpen(true); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing?.id) {
        await cmsAdminApi.updateSource(editing.id, form);
      } else {
        await cmsAdminApi.createSource(form);
      }
      mutate();
      setModalOpen(false);
    } catch (err) {
      console.error('Error saving source:', err);
      showToast(t('failedToSaveSource'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTest = async (id: string) => {
    try {
      const result = await cmsAdminApi.testSource(id);
      setTestResults((prev) => ({ ...prev, [id]: result }));
    } catch {
      setTestResults((prev) => ({ ...prev, [id]: { status: 'error', message: t('requestFailed') } }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('sourcesTitle')}</h1>
          <p className="text-gray-600 mt-1">{t('sourcesSubtitle')}</p>
        </div>
        <button onClick={openCreate} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          {t('newSource')}
        </button>
      </div>

      {isLoading && <div className="text-center py-8 text-gray-500">{t('loading')}</div>}
      {error && <div className="text-center py-8 text-red-500">{t('failedToLoadSources')}</div>}

      {sources && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colName')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colType')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colBaseUrl')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colAuth')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colStatus')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {sources.map((s) => (
                <tr key={s.id}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{s.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{s.type}</td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{s.baseUrl}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{s.authType}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs rounded-full ${s.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                      {s.enabled ? t('enabled') : t('disabled')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm space-x-2">
                    <button onClick={() => openEdit(s)} className="text-indigo-600 hover:text-indigo-800">{tc('edit')}</button>
                    <button onClick={() => s.id && handleTest(s.id)} className="text-blue-600 hover:text-blue-800">{t('test')}</button>
                    {s.id && testResults[s.id] && (
                      <span className={`text-xs ${testResults[s.id].status === 'ok' ? 'text-green-600' : 'text-red-600'}`}>
                        {testResults[s.id].message}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {sources.length === 0 && (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">{t('noSources')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <h2 className="text-xl font-bold text-gray-900">{editing ? t('editSource') : t('createSource')}</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldName')}</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800" placeholder="e.g. DGT Drupal" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldBaseUrl')}</label>
                <input type="url" required value={form.baseUrl} onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800" placeholder="https://drupal.dgt.pt/jsonapi" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldAuthType')}</label>
                <select value={form.authType} onChange={(e) => setForm({ ...form, authType: e.target.value as CmsSource['authType'] })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800">
                  <option value="NONE">{t('authNone')}</option>
                  <option value="BASIC">{t('authBasic')}</option>
                  <option value="BEARER">{t('authBearer')}</option>
                </select>
              </div>

              {form.authType !== 'NONE' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {form.authType === 'BEARER' ? t('fieldToken') : t('fieldUsername')}
                    </label>
                    <input type="text" value={form.authUsername || ''} onChange={(e) => setForm({ ...form, authUsername: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800" />
                  </div>
                  {form.authType === 'BASIC' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldPassword')}</label>
                      <input type="password" value={form.authPassword || ''} onChange={(e) => setForm({ ...form, authPassword: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800" />
                    </div>
                  )}
                </>
              )}

              <div className="flex items-center gap-2">
                <input type="checkbox" id="src-enabled" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
                <label htmlFor="src-enabled" className="text-sm text-gray-700">{t('enabled')}</label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-gray-700 border rounded-lg hover:bg-gray-50">{tc('cancel')}</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 text-sm text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50">
                  {submitting ? t('saving') : tc('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}
