'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { useTranslations } from 'next-intl';
import { cmsAdminApi, CmsSlot, CmsSource, CmsSlotResponse, FieldMappingEntry, SlotTemplateDto, ExcludeFilterRule } from '@/lib/api';
import { Toast } from '@/components/Toast';
import { useToast } from '@/hooks/useToast';

const RENDERER_HINTS = ['accordion', 'card-grid', 'news-list', 'menu-tree', 'stat-cards'];
const FIELD_TYPES: FieldMappingEntry['type'][] = ['text', 'html', 'integer', 'decimal', 'boolean', 'datetime', 'image', 'url', 'pipe-after'];
const CACHE_PRESETS = [
  { label: '2 min', value: 120 },
  { label: '5 min', value: 300 },
  { label: '10 min', value: 600 },
  { label: '30 min', value: 1800 },
];

const emptySlot: CmsSlot = {
  slotId: '', label: '', source: { id: '' }, contentType: '',
  fieldMapping: {}, sortParam: '', filterPublished: true,
  cacheTtlSeconds: 300, rendererHint: '', enabled: true,
  queryFilters: {},
};

interface MappingRow { key: string; source: string; type: FieldMappingEntry['type']; }
interface FilterRow { key: string; value: string; }
interface ExcludeRow { field: string; operator: ExcludeFilterRule['operator']; value: string; }

export default function CmsSlotsPage() {
  const t = useTranslations('cmsAdmin');
  const tc = useTranslations('common');
  const { toast, showToast, hideToast } = useToast();
  const { data: slots, error, isLoading, mutate } = useSWR('cms-slots', cmsAdminApi.getSlots);
  const { data: sources } = useSWR('cms-sources-for-slots', cmsAdminApi.getSources);
  const { data: templates } = useSWR('cms-slot-templates', cmsAdminApi.getSlotTemplates);
  const [editing, setEditing] = useState<CmsSlot | null>(null);
  const [form, setForm] = useState<CmsSlot>(emptySlot);
  const [mappingRows, setMappingRows] = useState<MappingRow[]>([]);
  const [filterRows, setFilterRows] = useState<FilterRow[]>([]);
  const [excludeRows, setExcludeRows] = useState<ExcludeRow[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState<CmsSlotResponse | null>(null);
  const [previewSlotId, setPreviewSlotId] = useState<string | null>(null);
  const [resourceTypes, setResourceTypes] = useState<string[]>([]);
  const [browsingTypes, setBrowsingTypes] = useState(false);

  const toMappingRows = (fm: Record<string, FieldMappingEntry>): MappingRow[] =>
    Object.entries(fm).map(([key, v]) => ({ key, source: v.source, type: v.type }));

  const fromMappingRows = (rows: MappingRow[]): Record<string, FieldMappingEntry> => {
    const result: Record<string, FieldMappingEntry> = {};
    rows.forEach((r) => { if (r.key) result[r.key] = { source: r.source, type: r.type }; });
    return result;
  };

  const toFilterRows = (qf?: Record<string, string>): FilterRow[] =>
    Object.entries(qf ?? {}).map(([key, value]) => ({ key, value }));

  const fromFilterRows = (rows: FilterRow[]): Record<string, string> => {
    const result: Record<string, string> = {};
    rows.forEach((r) => { if (r.key) result[r.key] = r.value; });
    return result;
  };

  const toExcludeRows = (rules?: ExcludeFilterRule[]): ExcludeRow[] =>
    (rules ?? []).map((r) => ({ field: r.field, operator: r.operator, value: r.value }));

  const fromExcludeRows = (rows: ExcludeRow[]): ExcludeFilterRule[] =>
    rows.filter((r) => r.field && r.value).map((r) => ({ field: r.field, operator: r.operator, value: r.value }));

  const applyTemplate = (templateId: string) => {
    const template = templates?.find((t) => t.id === templateId);
    if (!template) return;
    setForm({
      ...form,
      contentType: template.contentType,
      rendererHint: template.rendererHint,
      langcodeStrategy: template.langcodeStrategy,
      cacheTtlSeconds: template.cacheTtlSeconds,
      filterPublished: template.filterPublished,
      fieldMapping: template.fieldMapping as Record<string, FieldMappingEntry>,
      queryFilters: template.queryFilters ?? {},
    });
    setMappingRows(toMappingRows(template.fieldMapping as Record<string, FieldMappingEntry>));
    setFilterRows(toFilterRows(template.queryFilters));
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptySlot });
    setMappingRows([{ key: '', source: '', type: 'text' }]);
    setFilterRows([]);
    setExcludeRows([]);
    setModalOpen(true);
  };

  const openEdit = (s: CmsSlot) => {
    setEditing(s);
    setForm({ ...s });
    setMappingRows(toMappingRows(s.fieldMapping as Record<string, FieldMappingEntry>));
    setFilterRows(toFilterRows(s.queryFilters));
    setExcludeRows(toExcludeRows(s.excludeFilters));
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...form, fieldMapping: fromMappingRows(mappingRows), queryFilters: fromFilterRows(filterRows), excludeFilters: fromExcludeRows(excludeRows) };
      if (editing?.id) {
        await cmsAdminApi.updateSlot(editing.id, payload);
      } else {
        await cmsAdminApi.createSlot(payload);
      }
      mutate();
      setModalOpen(false);
    } catch (err) {
      console.error('Error saving slot:', err);
      showToast(t('failedToSaveSlot'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePreview = async (id: string) => {
    try {
      setPreviewSlotId(id);
      const result = await cmsAdminApi.previewSlot(id);
      setPreview(result);
    } catch {
      showToast(t('previewFailed'), 'error');
      setPreview(null);
      setPreviewSlotId(null);
    }
  };

  const handleInvalidateCache = async (id: string) => {
    try {
      await cmsAdminApi.invalidateSlotCache(id);
      showToast(t('cacheInvalidated'), 'success');
    } catch {
      showToast(t('failedToInvalidateCache'), 'error');
    }
  };

  const handleDelete = async (slot: CmsSlot) => {
    if (!slot.id) return;
    const confirmed = window.confirm(t('confirmDeleteSlot', { label: slot.label, slotId: slot.slotId }));
    if (!confirmed) return;
    try {
      await cmsAdminApi.deleteSlot(slot.id);
      showToast(t('slotDeleted'), 'success');
      mutate();
    } catch {
      showToast(t('failedToDeleteSlot'), 'error');
    }
  };

  const handleBrowseTypes = async () => {
    const sourceId = (form.source as { id: string })?.id;
    if (!sourceId) return;
    setBrowsingTypes(true);
    try {
      const types = await cmsAdminApi.getSourceResourceTypes(sourceId);
      setResourceTypes(types);
    } catch {
      setResourceTypes([]);
    } finally {
      setBrowsingTypes(false);
    }
  };

  const addMappingRow = () => setMappingRows([...mappingRows, { key: '', source: '', type: 'text' }]);
  const removeMappingRow = (i: number) => setMappingRows(mappingRows.filter((_, idx) => idx !== i));
  const updateMappingRow = (i: number, field: keyof MappingRow, value: string) => {
    const rows = [...mappingRows];
    rows[i] = { ...rows[i], [field]: value };
    setMappingRows(rows);
  };

  const addFilterRow = () => setFilterRows([...filterRows, { key: '', value: '' }]);
  const removeFilterRow = (i: number) => setFilterRows(filterRows.filter((_, idx) => idx !== i));
  const updateFilterRow = (i: number, field: keyof FilterRow, value: string) => {
    const rows = [...filterRows];
    rows[i] = { ...rows[i], [field]: value };
    setFilterRows(rows);
  };

  const addExcludeRow = () => setExcludeRows([...excludeRows, { field: '', operator: 'contains', value: '' }]);
  const removeExcludeRow = (i: number) => setExcludeRows(excludeRows.filter((_, idx) => idx !== i));
  const updateExcludeRow = (i: number, key: keyof ExcludeRow, value: string) => {
    const rows = [...excludeRows];
    rows[i] = { ...rows[i], [key]: value };
    setExcludeRows(rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('slotsTitle')}</h1>
          <p className="text-gray-600 mt-1">{t('slotsSubtitle')}</p>
        </div>
        <button onClick={openCreate} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          {t('newSlot')}
        </button>
      </div>

      {isLoading && <div className="text-center py-8 text-gray-500">{t('loading')}</div>}
      {error && <div className="text-center py-8 text-red-500">{t('failedToLoadSlots')}</div>}

      {slots && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colSlotId')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colLabel')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colSource')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colRenderer')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colCacheTtl')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colStatus')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {slots.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 text-sm font-mono text-gray-900">{s.slotId}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{s.label}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{(s.source as CmsSource)?.name || '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{s.rendererHint || '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{s.cacheTtlSeconds}s</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs rounded-full ${s.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                      {s.enabled ? t('enabled') : t('disabled')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm space-x-2">
                    <button onClick={() => openEdit(s)} className="text-indigo-600 hover:text-indigo-800">{tc('edit')}</button>
                    <button onClick={() => s.id && handlePreview(s.id)} className="text-blue-600 hover:text-blue-800">{t('preview')}</button>
                    <button onClick={() => s.id && handleInvalidateCache(s.id)} className="text-orange-600 hover:text-orange-800">{t('clearCache')}</button>
                    <button onClick={() => handleDelete(s)} className="text-red-600 hover:text-red-800">{tc('delete')}</button>
                  </td>
                </tr>
              ))}
              {slots.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">{t('noSlots')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Preview panel */}
      {preview && previewSlotId && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900">{t('previewTitle')} — {preview.slotId}</h3>
            <button onClick={() => { setPreview(null); setPreviewSlotId(null); }} className="text-gray-400 hover:text-gray-600">✕</button>
          </div>

          {/* Diagnostics block */}
          {preview.diagnostics && (
            <div className={`rounded-lg border p-4 text-sm space-y-2 ${preview.diagnostics.error ? 'bg-red-50 border-red-200' : preview.items.length === 0 ? 'bg-amber-50 border-amber-200' : 'bg-green-50 border-green-200'}`}>
              <p className="font-medium text-gray-700">Diagnóstico</p>

              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-600">
                <span>
                  HTTP{' '}
                  <span className={`font-mono font-semibold ${preview.diagnostics.httpStatus === 200 ? 'text-green-700' : 'text-red-700'}`}>
                    {preview.diagnostics.httpStatus ?? '—'}
                  </span>
                </span>
                <span>Itens brutos: <span className="font-mono font-semibold text-gray-800">{preview.diagnostics.rawItemCount ?? 0}</span></span>
                {preview.diagnostics.totalInSource !== null && preview.diagnostics.totalInSource !== undefined && (
                  <span>Total na fonte (sem filtros): <span className="font-mono font-semibold text-gray-800">{preview.diagnostics.totalInSource}</span></span>
                )}
              </div>

              <div className="flex items-start gap-2 text-xs text-gray-700 break-all">
                <span className="shrink-0 font-medium">URL:</span>
                <a
                  href={preview.diagnostics.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-600 hover:text-indigo-800 hover:underline font-mono"
                >
                  {preview.diagnostics.sourceUrl}
                </a>
              </div>

              {preview.diagnostics.hint && (
                <p className="text-xs text-amber-800 bg-amber-100 rounded px-3 py-2">{preview.diagnostics.hint}</p>
              )}
              {preview.diagnostics.error && (
                <p className="text-xs text-red-700 bg-red-100 rounded px-3 py-2">{preview.diagnostics.error}</p>
              )}
            </div>
          )}

          {/* Items */}
          {preview.items.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-medium text-gray-500 uppercase">{preview.items.length} item(s) devolvido(s)</p>
              {preview.items.map((item, i) => (
                <div key={item.id ?? i} className="bg-gray-50 rounded border border-gray-200 p-3">
                  <p className="text-xs font-mono text-gray-400 mb-1">{item.id}</p>
                  <pre className="text-xs text-gray-800 whitespace-pre-wrap">{JSON.stringify(item.fields, null, 2)}</pre>
                </div>
              ))}
            </div>
          ) : (
            !preview.diagnostics?.error && (
              <p className="text-sm text-center text-gray-400 py-4">Nenhum item devolvido</p>
            )
          )}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <h2 className="text-xl font-bold text-gray-900">{editing ? t('editSlot') : t('createSlot')}</h2>

              {!editing && templates && templates.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('applyTemplate')}</label>
                  <select
                    onChange={(e) => { if (e.target.value) applyTemplate(e.target.value); }}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800"
                    defaultValue=""
                  >
                    <option value="">{t('selectTemplate')}</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>{t.label} ({t.contentType})</option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">{t('templateHint')}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldSlotId')}</label>
                  <input type="text" required value={form.slotId} disabled={!!editing}
                    onChange={(e) => setForm({ ...form, slotId: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 disabled:bg-gray-100" placeholder="e.g. news" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldLabel')}</label>
                  <input type="text" required value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800" placeholder="e.g. Notícias" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('colSource')}</label>
                  <select required value={(form.source as { id: string })?.id || ''}
                    onChange={(e) => setForm({ ...form, source: { id: e.target.value } })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800">
                    <option value="">{t('selectSource')}</option>
                    {sources?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldContentType')}</label>
                  <div className="flex gap-2">
                    <input type="text" required value={form.contentType}
                      onChange={(e) => setForm({ ...form, contentType: e.target.value })}
                      list="resource-types-list"
                      className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800" placeholder="e.g. node/news" />
                    <datalist id="resource-types-list">
                      {resourceTypes.map((rt) => <option key={rt} value={rt} />)}
                    </datalist>
                    <button type="button" onClick={handleBrowseTypes} disabled={!(form.source as { id: string })?.id || browsingTypes}
                      title="Browse available resource types from the selected source"
                      className="shrink-0 px-3 py-2 text-xs border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40 text-gray-700">
                      {browsingTypes ? '…' : '⬇ Browse'}
                    </button>
                  </div>
                  {resourceTypes.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {resourceTypes.map((rt) => (
                        <button key={rt} type="button"
                          onClick={() => setForm({ ...form, contentType: rt })}
                          className={`px-2 py-0.5 text-xs rounded border transition-colors ${form.contentType === rt ? 'bg-indigo-100 border-indigo-400 text-indigo-700' : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-indigo-300'}`}>
                          {rt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldRendererHint')}</label>
                  <select value={form.rendererHint || ''} onChange={(e) => setForm({ ...form, rendererHint: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800">
                    <option value="">{t('rendererNone')}</option>
                    {RENDERER_HINTS.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldSortParam')}</label>
                  <input type="text" value={form.sortParam || ''} onChange={(e) => setForm({ ...form, sortParam: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800" placeholder="e.g. field_weight" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldLangcodeStrategy')}</label>
                  <select value={(form as any).langcodeStrategy || 'none'}
                    onChange={(e) => setForm({ ...form, langcodeStrategy: e.target.value } as any)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800">
                    <option value="none">{t('langNone')}</option>
                    <option value="passthrough">{t('langPassthrough')}</option>
                    <option value="pt">pt (Português)</option>
                    <option value="en">en (English)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldCacheTtl')}</label>
                  <select value={form.cacheTtlSeconds} onChange={(e) => setForm({ ...form, cacheTtlSeconds: Number(e.target.value) })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800">
                    {CACHE_PRESETS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldDefaultSize')}</label>
                  <input
                    type="number" min={1} max={100}
                    value={(form as any).defaultSize ?? ''}
                    onChange={(e) => setForm({ ...form, defaultSize: e.target.value ? Number(e.target.value) : null } as any)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800"
                    placeholder={t('defaultSizePlaceholder')}
                  />
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={form.filterPublished} onChange={(e) => setForm({ ...form, filterPublished: e.target.checked })} />
                  {t('filterPublished')}
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
                  {t('enabled')}
                </label>
              </div>

              {/* Field Mapping Builder */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-gray-700">{t('fieldMapping')}</label>
                  <button type="button" onClick={addMappingRow} className="text-xs text-indigo-600 hover:text-indigo-800">{t('addField')}</button>
                </div>
                <p className="text-xs text-gray-500 mb-2">{t('imageFieldHint')}</p>
                <div className="space-y-2">
                  {mappingRows.map((row, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <input type="text" value={row.key} onChange={(e) => updateMappingRow(i, 'key', e.target.value)}
                        className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-sm text-gray-800" placeholder={t('outputField')} />
                      <input type="text" value={row.source} onChange={(e) => updateMappingRow(i, 'source', e.target.value)}
                        className="flex-[2] border border-gray-300 rounded px-2 py-1.5 text-sm text-gray-800" placeholder={t('sourcePathPlaceholder')} />
                      <select value={row.type} onChange={(e) => updateMappingRow(i, 'type', e.target.value)}
                        className="w-28 border border-gray-300 rounded px-2 py-1.5 text-sm text-gray-800">
                        {FIELD_TYPES.map((ft) => <option key={ft} value={ft}>{ft}</option>)}
                      </select>
                      <button type="button" onClick={() => removeMappingRow(i)} className="text-red-400 hover:text-red-600 text-lg">×</button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Query Filters */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-gray-700">{t('queryFilters')}</label>
                  <button type="button" onClick={addFilterRow} className="text-xs text-indigo-600 hover:text-indigo-800">{t('addFilter')}</button>
                </div>
                <p className="text-xs text-gray-500 mb-2">{t('queryFiltersHint')}</p>
                <div className="space-y-2">
                  {filterRows.map((row, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <input type="text" value={row.key} onChange={(e) => updateFilterRow(i, 'key', e.target.value)}
                        className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-sm text-gray-800" placeholder={t('filterKeyPlaceholder')} />
                      <input type="text" value={row.value} onChange={(e) => updateFilterRow(i, 'value', e.target.value)}
                        className="flex-[2] border border-gray-300 rounded px-2 py-1.5 text-sm text-gray-800" placeholder={t('filterValuePlaceholder')} />
                      <button type="button" onClick={() => removeFilterRow(i)} className="text-red-400 hover:text-red-600 text-lg">×</button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Exclude Filters */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-gray-700">{t('excludeFilters')}</label>
                  <button type="button" onClick={addExcludeRow} className="text-xs text-indigo-600 hover:text-indigo-800">{t('addExcludeRule')}</button>
                </div>
                <p className="text-xs text-gray-500 mb-2">{t('excludeFiltersHint')}</p>
                <div className="space-y-2">
                  {excludeRows.map((row, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <input type="text" value={row.field} onChange={(e) => updateExcludeRow(i, 'field', e.target.value)}
                        className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-sm text-gray-800" placeholder={t('excludeFieldPlaceholder')} />
                      <select value={row.operator} onChange={(e) => updateExcludeRow(i, 'operator', e.target.value)}
                        className="w-36 border border-gray-300 rounded px-2 py-1.5 text-sm text-gray-800">
                        <option value="eq">{t('excludeOperatorEq')}</option>
                        <option value="contains">{t('excludeOperatorContains')}</option>
                        <option value="starts_with">{t('excludeOperatorStartsWith')}</option>
                      </select>
                      <input type="text" value={row.value} onChange={(e) => updateExcludeRow(i, 'value', e.target.value)}
                        className="flex-[2] border border-gray-300 rounded px-2 py-1.5 text-sm text-gray-800" placeholder={t('excludeValuePlaceholder')} />
                      <button type="button" onClick={() => removeExcludeRow(i)} className="text-red-400 hover:text-red-600 text-lg">×</button>
                    </div>
                  ))}
                  {excludeRows.length === 0 && (
                    <p className="text-xs text-gray-400 italic">{t('excludeNoRules')}</p>
                  )}
                </div>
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
