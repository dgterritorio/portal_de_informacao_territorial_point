'use client';

import { useState, useCallback, useEffect } from 'react';
import useSWR from 'swr';
import { useTranslations } from 'next-intl';
import {
  catalogApi,
  catalogImagesApi,
  CatalogResource,
  CatalogImage,
  CatalogVocabularyDto,
  CreateCatalogResourceRequest,
  UpdateCatalogResourceRequest,
  EstadoRecurso,
  Idioma,
  Prioridade,
  Page,
} from '@/lib/api';
import { Toast } from '@/components/Toast';
import { useToast } from '@/hooks/useToast';
import { Pagination } from '@/components/Pagination';

type ViewMode = 'list' | 'view' | 'edit' | 'create';

const TAB_KEYS = [
  { key: 'identificacao' as const, icon: '1' },
  { key: 'classificacao' as const, icon: '2' },
  { key: 'pesquisa' as const, icon: '3' },
  { key: 'links' as const, icon: '4' },
  { key: 'dados' as const, icon: '5' },
  { key: 'apresentacao' as const, icon: '6' },
];

type TabKey = 'identificacao' | 'classificacao' | 'pesquisa' | 'links' | 'dados' | 'apresentacao';

const EMPTY_FORM: CreateCatalogResourceRequest = {
  titulo: '',
  estado: 'ATIVO',
  idioma: 'PT',
  prioridade: 'MEDIA',
};

function estadoPillClass(estado: string) {
  if (estado === 'ATIVO') return 'bg-green-100 text-green-800';
  if (estado === 'RASCUNHO') return 'bg-yellow-100 text-yellow-800';
  return 'bg-gray-100 text-gray-600';
}

/* ─── Read-only viewer helpers ─────────────────────────────────────── */

const ViewSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="bg-white border border-[#dfe7f0] rounded-[14px] overflow-hidden">
    <div className="px-5 py-3 bg-[#f7f9fc] border-b border-[#dfe7f0]">
      <h3 className="m-0 text-[12px] font-bold text-[#64748b] uppercase tracking-[0.04em]">{title}</h3>
    </div>
    <dl className="divide-y divide-[#f0f4f8] px-5">{children}</dl>
  </div>
);

const ViewField: React.FC<{ label: string; value?: string | string[] | null }> = ({ label, value }) => {
  if (!value || (Array.isArray(value) && value.length === 0)) return null;
  return (
    <div className="py-3 grid grid-cols-[180px_1fr] gap-4">
      <dt className="text-[13px] font-semibold text-[#64748b] pt-0.5 self-start">{label}</dt>
      <dd className="text-[14px] text-[#172846]">
        {Array.isArray(value) ? (
          <div className="flex flex-wrap gap-1.5">
            {value.map((v, i) => (
              <span key={i} className="bg-[#eff6ff] text-[#4f46e5] text-[12px] px-2.5 py-0.5 rounded-full border border-[#c7d2fe]">{v}</span>
            ))}
          </div>
        ) : value.startsWith('http') ? (
          <a href={value} target="_blank" rel="noopener noreferrer" className="text-[#4f46e5] hover:underline break-all">{value}</a>
        ) : value}
      </dd>
    </div>
  );
};

/* ─── Page component ────────────────────────────────────────────────── */

export default function CatalogManagementPage() {
  const t = useTranslations('catalog');
  const { toast, showToast, hideToast } = useToast();

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [page, setPage] = useState(0);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [idiomaFilter, setIdiomaFilter] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('identificacao');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [formData, setFormData] = useState<CreateCatalogResourceRequest>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Image management state
  const [imagePage, setImagePage] = useState(0);
  const [uploadingFile, setUploadingFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Derived helpers that need t()
  const TABS = TAB_KEYS.map(tab => ({
    ...tab,
    label: t(`tab${tab.key.charAt(0).toUpperCase()}${tab.key.slice(1)}` as Parameters<typeof t>[0]),
  }));

  const getEstadoLabel = (estado: string) => {
    if (estado === 'ATIVO') return t('statusAtivo');
    if (estado === 'RASCUNHO') return t('statusRascunho');
    return t('statusInativo');
  };

  const getPrioridadeLabel = (p: string) => {
    if (p === 'ALTA') return t('prioridadeAlta');
    if (p === 'MEDIA') return t('prioridadeMedia');
    return t('prioridadeBaixa');
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText);
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const { data: imageData, mutate: mutateImages } = useSWR(
    ['catalog-images', imagePage],
    () => catalogImagesApi.listImages(imagePage, 12),
  );

  const { data, error, isLoading, mutate } = useSWR<Page<CatalogResource>>(
    ['catalog-resources', page, debouncedSearch, sortBy, sortDir, idiomaFilter],
    () => catalogApi.getEntries(page, 20, undefined, idiomaFilter ? (idiomaFilter as Idioma) : undefined, debouncedSearch || undefined, sortBy, sortDir.toUpperCase()),
  );

  const { data: selectedResource, mutate: mutateSelected } = useSWR<CatalogResource>(
    selectedId ? ['catalog-resource', selectedId] : null,
    () => catalogApi.getEntryById(selectedId!),
  );

  useEffect(() => {
    if (selectedResource) {
      setFormData({
        titulo: selectedResource.titulo,
        estado: selectedResource.estado,
        idioma: selectedResource.idioma,
        sigla: selectedResource.sigla || '',
        descricaoCurta: selectedResource.descricaoCurta || '',
        useEsteRecursoPara: selectedResource.useEsteRecursoPara || '',
        temas: selectedResource.temas || [],
        tipoConteudo: selectedResource.tipoConteudo,
        sistemaFonte: selectedResource.sistemaFonte || [],
        ambitoTerritorial: selectedResource.ambitoTerritorial,
        publicoAlvo: selectedResource.publicoAlvo || [],
        necessidadesUtilizador: selectedResource.necessidadesUtilizador || [],
        perguntasAssociadas: selectedResource.perguntasAssociadas || [],
        palavrasChave: selectedResource.palavrasChave || [],
        linkPrincipal: selectedResource.linkPrincipal || '',
        linkMapa: selectedResource.linkMapa || '',
        linkDownload: selectedResource.linkDownload || '',
        linkMetadados: selectedResource.linkMetadados || '',
        linkApiServico: selectedResource.linkApiServico || '',
        linkDocumentacao: selectedResource.linkDocumentacao || '',
        disponibilidadeAcesso: selectedResource.disponibilidadeAcesso || [],
        prioridade: selectedResource.prioridade,
        badgeTexto: selectedResource.badgeTexto || '',
        imagemUrl: selectedResource.imagemUrl || '',
        imagemAltText: selectedResource.imagemAltText || '',
      });
    }
  }, [selectedResource]);

  const entries = data?.content || [];
  const totalPages = data?.totalPages || 0;

  const goList = useCallback(() => {
    setViewMode('list');
    setSelectedId(null);
    setFormData(EMPTY_FORM);
    setActiveTab('identificacao');
  }, []);

  const goView = useCallback((id: number) => {
    setSelectedId(id);
    setViewMode('view');
  }, []);

  const goEdit = useCallback((id: number) => {
    setSelectedId(id);
    setViewMode('edit');
    setActiveTab('identificacao');
  }, []);

  const goCreate = useCallback(() => {
    setSelectedId(null);
    setFormData(EMPTY_FORM);
    setViewMode('create');
    setActiveTab('identificacao');
  }, []);

  const updateField = useCallback(<K extends keyof CreateCatalogResourceRequest>(
    key: K,
    value: CreateCatalogResourceRequest[K],
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  }, []);

  const updateArrayField = useCallback((key: 'temas' | 'sistemaFonte' | 'publicoAlvo' | 'necessidadesUtilizador' | 'perguntasAssociadas' | 'palavrasChave' | 'disponibilidadeAcesso', value: string) => {
    const items = value.split(';').map((s) => s.trim()).filter(Boolean);
    setFormData((prev) => ({ ...prev, [key]: items }));
  }, []);

  const { data: temasOptions } = useSWR<CatalogVocabularyDto[]>('catalog-filters-temas', catalogApi.getFilterTemas);
  const { data: sistemasFonteOptions } = useSWR<CatalogVocabularyDto[]>('catalog-filters-sistemas', catalogApi.getFilterSistemasFonte);
  const { data: publicosAlvoOptions } = useSWR<CatalogVocabularyDto[]>('catalog-filters-publicos', catalogApi.getFilterPublicosAlvo);
  const { data: tipoConteudoOptions } = useSWR<CatalogVocabularyDto[]>('catalog-filters-tipos-conteudo', catalogApi.getFilterTiposConteudo);
  const { data: ambitoTerritorialOptions } = useSWR<CatalogVocabularyDto[]>('catalog-filters-ambitos', catalogApi.getFilterAmbitosTerritoriais);

  const toggleArrayValue = useCallback((key: 'temas' | 'sistemaFonte' | 'publicoAlvo' | 'necessidadesUtilizador' | 'perguntasAssociadas' | 'palavrasChave' | 'disponibilidadeAcesso', value: string) => {
    setFormData((prev) => {
      const current = (prev[key] as string[]) || [];
      const updated = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [key]: updated };
    });
  }, []);

  const handleSave = useCallback(async (isDraft: boolean) => {
    if (!formData.titulo) {
      showToast(t('requiredFields'), 'error');
      return;
    }
    setIsSaving(true);
    try {
      const dataToSave = { ...formData };
      if (isDraft) dataToSave.estado = 'RASCUNHO';

      if (selectedId && selectedResource) {
        const updateReq: UpdateCatalogResourceRequest = { ...dataToSave };
        await catalogApi.updateEntry(selectedId, updateReq);
      } else {
        await catalogApi.createEntry(dataToSave);
      }
      mutate();
      mutateSelected();
      showToast(t('savedSuccess'), 'success');
      if (viewMode === 'create') goList();
      else goView(selectedId!);
    } catch (err) {
      console.error('Save error:', err);
      showToast(t('errorSaving'), 'error');
    } finally {
      setIsSaving(false);
    }
  }, [formData, selectedId, selectedResource, showToast, mutate, mutateSelected, viewMode, goList, goView, t]);

  const handleDelete = useCallback(async () => {
    if (!selectedId) return;
    if (!confirm(t('confirmDeleteEntry'))) return;
    try {
      await catalogApi.deleteEntry(selectedId);
      mutate();
      showToast(t('deletedSuccess'), 'success');
      goList();
    } catch (err) {
      console.error('Delete error:', err);
      showToast(t('errorDeleting'), 'error');
    }
  }, [selectedId, showToast, mutate, goList, t]);

  const handleDuplicate = useCallback(async (id: number) => {
    setIsDuplicating(true);
    try {
      const newEntry = await catalogApi.duplicateEntry(id);
      mutate();
      showToast(t('duplicatedSuccess'), 'success');
      goEdit(newEntry.id);
    } catch (err) {
      console.error('Duplicate error:', err);
      showToast(t('errorDuplicating'), 'error');
    } finally {
      setIsDuplicating(false);
    }
  }, [mutate, showToast, goEdit, t]);

  const handleExportCsv = useCallback(async () => {
    setIsExporting(true);
    try {
      await catalogApi.exportToCsv(
        idiomaFilter ? (idiomaFilter as Idioma) : undefined,
        debouncedSearch || undefined,
      );
      showToast(t('exportCsvSuccess'), 'success');
    } catch (err) {
      console.error('Export CSV error:', err);
      showToast(t('exportCsvError'), 'error');
    } finally {
      setIsExporting(false);
    }
  }, [idiomaFilter, debouncedSearch, showToast, t]);

  const handleSort = useCallback((column: string) => {
    if (sortBy === column) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortDir('asc');
    }
    setPage(0);
  }, [sortBy]);

  const SortIndicator: React.FC<{ column: string }> = ({ column }) => {
    if (sortBy !== column) return <span className="ml-1 opacity-30">⇅</span>;
    return <span className="ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Error: {error.message}</p>
      </div>
    );
  }

  const activeTabIdx = TABS.findIndex((tab) => tab.key === activeTab);

  /* ── Breadcrumb ──────────────────────────────────────────────────── */
  const Breadcrumb = () => (
    <nav className="flex items-center gap-2 text-[13px] text-[#64748b] mb-6">
      <button onClick={goList} className="hover:text-[#4f46e5] font-semibold transition-colors">
        {t('breadcrumbRoot')}
      </button>
      {viewMode !== 'list' && selectedResource && (
        <>
          <span className="text-[#c0ccd8]">›</span>
          {viewMode === 'view' ? (
            <span className="text-[#172846] font-semibold">{selectedResource.titulo}</span>
          ) : (
            <button onClick={() => goView(selectedId!)} className="hover:text-[#4f46e5] transition-colors">
              {selectedResource.titulo}
            </button>
          )}
        </>
      )}
      {viewMode !== 'list' && viewMode !== 'view' && (
        <>
          <span className="text-[#c0ccd8]">›</span>
          <span className="text-[#172846] font-semibold">
            {viewMode === 'create' ? t('breadcrumbNew') : t('breadcrumbEdit')}
          </span>
        </>
      )}
    </nav>
  );

  /* ══════════════════════════════════════════════════════════════════
     LIST VIEW
  ══════════════════════════════════════════════════════════════════ */
  if (viewMode === 'list') {
    return (
      <div className="max-w-[1400px] mx-auto pb-24">
        <div className="flex justify-between gap-5 items-end mb-8">
          <div>
            <h1 className="text-[32px] tracking-[-0.03em] text-[#081933] font-bold m-0 mb-1">
              {t('pageTitle')}
            </h1>
            <p className="text-[#55657d] font-semibold m-0">{t('pageSubtitle')}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleExportCsv}
              disabled={isExporting}
              className="bg-white border border-[#ccd6e4] text-[#172846] py-[11px] px-5 rounded-[10px] font-extrabold flex items-center gap-2 hover:bg-[#f5f8fc] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a2 2 0 002 2h14a2 2 0 002-2v-3" />
              </svg>
              {isExporting ? t('exportingCsv') : t('btnExportCsv')}
            </button>
            <button
              onClick={goCreate}
              className="bg-[#4f46e5] border-[#4f46e5] text-white py-[11px] px-5 rounded-[10px] font-extrabold flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              {t('newEntry')}
            </button>
          </div>
        </div>

        <div className="mb-4 flex gap-3 items-center">
          <div className="relative max-w-sm">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9eafc0] pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
            </svg>
            <input
              type="text"
              placeholder={t('searchPlaceholder')}
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#ccd6e4] rounded-[10px] bg-white text-[#172846] focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/30"
            />
          </div>
          <select
            value={idiomaFilter}
            onChange={e => { setIdiomaFilter(e.target.value); setPage(0); }}
            className="px-3 py-2.5 text-sm border border-[#ccd6e4] rounded-[10px] bg-white text-[#172846] focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/30"
          >
            <option value="">{t('filterAll')}</option>
            <option value="PT">{t('filterPT')}</option>
            <option value="EN">{t('filterEN')}</option>
          </select>
        </div>

        <div className="bg-white border border-[#dfe7f0] rounded-[18px] shadow-[0_12px_34px_rgba(12,29,54,0.08)] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#dfe7f0] bg-[#f7f9fc]">
                {([
                  { key: 'id', label: t('colId') },
                  { key: 'titulo', label: t('colTitulo') },
                  { key: 'estado', label: t('colEstado') },
                  { key: 'tipoConteudo', label: t('colTipo') },
                  { key: 'prioridade', label: t('colPrioridade') },
                  { key: 'idioma', label: t('colIdioma') },
                ] as const).map(({ key, label }) => (
                  <th key={key} className="text-left px-4 py-3 text-[13px] uppercase tracking-[0.04em] text-[#64748b] font-bold">
                    <button
                      onClick={() => handleSort(key)}
                      className="flex items-center hover:text-[#4f46e5] transition-colors font-bold uppercase tracking-[0.04em] text-[13px]"
                    >
                      {label}<SortIndicator column={key} />
                    </button>
                  </th>
                ))}
                <th className="text-left px-4 py-3 text-[13px] uppercase tracking-[0.04em] text-[#64748b] font-bold">
                  {t('colFonte')}
                </th>
                <th className="px-4 py-3 w-28"></th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#9eafc0] text-sm">
                    {t('noEntriesFound')}
                  </td>
                </tr>
              )}
              {entries.map((entry) => (
                <tr
                  key={entry.id}
                  onClick={() => goView(entry.id)}
                  className="border-b border-[#e5ebf3] cursor-pointer hover:bg-[#f5f8fc] transition-colors"
                >
                  <td className="px-4 py-3 text-sm font-mono text-[#4f46e5]">{entry.id}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-[#10213b] max-w-[360px] truncate">{entry.titulo}</td>
                  <td className="px-4 py-3 text-sm" onClick={e => e.stopPropagation()}>
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-bold ${estadoPillClass(entry.estado)}`}>
                      {getEstadoLabel(entry.estado)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-[#47566e]">
                    {entry.tipoConteudo ? entry.tipoConteudo.replace(/_/g, ' ') : '—'}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-bold ${
                      entry.prioridade === 'ALTA' ? 'bg-red-50 text-red-700' :
                      entry.prioridade === 'MEDIA' ? 'bg-blue-50 text-blue-700' :
                      'bg-gray-50 text-gray-600'
                    }`}>
                      {getPrioridadeLabel(entry.prioridade || 'MEDIA')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-bold ${
                      entry.idioma === 'EN' ? 'bg-purple-50 text-purple-700' : 'bg-indigo-50 text-indigo-700'
                    }`}>
                      {entry.idioma === 'EN' ? t('filterEN') : t('filterPT')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-[#47566e]">{(entry.sistemaFonte || []).join(', ') || '—'}</td>
                  <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => handleDuplicate(entry.id)}
                        disabled={isDuplicating}
                        className="bg-[#f0fdf4] text-[#16a34a] border border-[#bbf7d0] px-3 py-1 rounded-lg text-xs font-bold hover:bg-[#dcfce7] transition-colors disabled:opacity-50"
                      >
                        {t('btnDuplicate')}
                      </button>
                      <button
                        onClick={() => goEdit(entry.id)}
                        className="bg-[#eff6ff] text-[#4f46e5] border border-[#c7d2fe] px-3 py-1 rounded-lg text-xs font-bold hover:bg-[#e0e7ff] transition-colors"
                      >
                        {t('btnEdit')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalElements={data?.totalElements || 0}
            pageSize={20}
            onPageChange={setPage}
          />
        </div>

        <Toast toast={toast} onClose={hideToast} />
      </div>
    );
  }

  /* ══════════════════════════════════════════════════════════════════
     VIEW (read-only)
  ══════════════════════════════════════════════════════════════════ */
  if (viewMode === 'view') {
    const r = selectedResource;
    return (
      <div className="max-w-[1400px] mx-auto pb-24">
        <Breadcrumb />

        {!r ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
          </div>
        ) : (
          <>
            <div className="flex justify-between gap-5 items-start mb-8">
              <div>
                <div className="flex items-center gap-3 flex-wrap mb-1">
                  <h1 className="text-[28px] tracking-[-0.03em] text-[#081933] font-bold m-0">{r.titulo}</h1>
                  {r.sigla && (
                    <span className="text-sm font-mono text-[#64748b] bg-[#f1f5f9] px-2 py-0.5 rounded">{r.sigla}</span>
                  )}
                  <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${estadoPillClass(r.estado)}`}>
                    {getEstadoLabel(r.estado)}
                  </span>
                </div>
                <p className="text-[#55657d] font-mono text-sm m-0">{r.id}</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => handleDuplicate(r.id)}
                  disabled={isDuplicating}
                  className="border border-[#bbf7d0] bg-[#f0fdf4] text-[#16a34a] py-[11px] px-5 rounded-[10px] font-extrabold flex items-center gap-2 hover:bg-[#dcfce7] transition-colors disabled:opacity-50"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  {t('btnDuplicate')}
                </button>
                <button
                  onClick={() => goEdit(r.id)}
                  className="bg-[#4f46e5] border-[#4f46e5] text-white py-[11px] px-5 rounded-[10px] font-extrabold flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  {t('btnEdit')}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)_380px] gap-[22px] items-start max-[1060px]:grid-cols-1">
              <div className="flex flex-col gap-4">
                <ViewSection title={t('tabIdentificacao')}>
                  <ViewField label={t('viewFieldId')} value={String(r.id)} />
                  <ViewField label={t('viewFieldTitulo')} value={r.titulo} />
                  <ViewField label={t('viewFieldSigla')} value={r.sigla} />
                  <ViewField label={t('viewFieldIdioma')} value={r.idioma} />
                  <ViewField label={t('viewFieldDescricaoCurta')} value={r.descricaoCurta} />
                  <ViewField label={t('viewFieldUseEsteRecursoPara')} value={r.useEsteRecursoPara} />
                </ViewSection>

                {(r.tipoConteudo || r.temas?.length || r.sistemaFonte?.length || r.ambitoTerritorial || r.publicoAlvo?.length) && (
                  <ViewSection title={t('tabClassificacao')}>
                    <ViewField label={t('viewFieldTipoConteudo')} value={r.tipoConteudo} />
                    <ViewField label={t('viewFieldTemas')} value={r.temas} />
                    <ViewField label={t('viewFieldSistemaFonte')} value={r.sistemaFonte} />
                    <ViewField label={t('viewFieldAmbitoTerritorial')} value={r.ambitoTerritorial} />
                    <ViewField label={t('viewFieldPublicoAlvo')} value={r.publicoAlvo} />
                  </ViewSection>
                )}

                {(r.necessidadesUtilizador?.length || r.perguntasAssociadas?.length || r.palavrasChave?.length) && (
                  <ViewSection title={t('tabPesquisa')}>
                    <ViewField label={t('viewFieldNecessidades')} value={r.necessidadesUtilizador} />
                    <ViewField label={t('viewFieldPerguntasAssociadas')} value={r.perguntasAssociadas} />
                    <ViewField label={t('viewFieldPalavrasChave')} value={r.palavrasChave} />
                  </ViewSection>
                )}

                {(r.linkPrincipal || r.linkMapa || r.linkDownload || r.linkMetadados || r.linkApiServico || r.linkDocumentacao) && (
                  <ViewSection title={t('tabLinks')}>
                    <ViewField label={t('viewFieldLinkPrincipal')} value={r.linkPrincipal} />
                    <ViewField label={t('viewFieldLinkMapa')} value={r.linkMapa} />
                    <ViewField label={t('viewFieldLinkDownload')} value={r.linkDownload} />
                    <ViewField label={t('viewFieldLinkMetadados')} value={r.linkMetadados} />
                    <ViewField label={t('viewFieldLinkApiServico')} value={r.linkApiServico} />
                    <ViewField label={t('viewFieldLinkDocumentacao')} value={r.linkDocumentacao} />
                  </ViewSection>
                )}

                <ViewSection title={t('tabDados')}>
                  <ViewField label={t('viewFieldDisponibilidade')} value={r.disponibilidadeAcesso} />
                  <ViewField label={t('viewFieldPrioridade')} value={r.prioridade} />
                </ViewSection>

                {(r.badgeTexto || r.imagemUrl) && (
                  <ViewSection title={t('tabApresentacao')}>
                    <ViewField label={t('viewFieldBadge')} value={r.badgeTexto} />
                    <ViewField label={t('viewFieldImagemUrl')} value={r.imagemUrl} />
                    <ViewField label={t('viewFieldImagemAltText')} value={r.imagemAltText} />
                  </ViewSection>
                )}
              </div>

              <aside className="bg-white border border-[#dfe7f0] rounded-[18px] shadow-[0_12px_34px_rgba(12,29,54,0.08)] sticky top-5 overflow-hidden">
                <div className="p-[18px] border-b border-[#dfe7f0]">
                  <h3 className="m-0 text-base font-bold text-[#10213b]">{t('viewPreviewTitle')}</h3>
                </div>
                <div className="m-[18px] border border-[#dfe7f0] rounded-2xl overflow-hidden bg-white">
                  <div className="h-[180px] relative overflow-hidden bg-[#edf2f7]">
                    {r.badgeTexto && (
                      <span className="absolute right-[10px] top-[10px] bg-white text-[#4f46e5] font-black py-[7px] px-[10px] rounded-full border border-[#e4e9f2] text-xs">
                        {r.badgeTexto}
                      </span>
                    )}
                    {r.imagemUrl && (
                      <img src={r.imagemUrl} alt={r.imagemAltText || ''} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="p-[18px]">
                    <h2 className="text-[20px] leading-[1.12] m-0 mb-[8px] text-[#10213b]">{r.titulo}</h2>
                    <p className="text-[#43536a] m-0 mb-4 text-sm">{r.descricaoCurta || '—'}</p>
                    <div className="grid gap-2 text-[13px] text-gray-700">
                      {r.temas?.[0] && <div className="flex gap-2"><b className="w-20 font-extrabold shrink-0">{t('previewTema')}</b><span className="text-[#47566e]">{r.temas[0]}</span></div>}
                      {r.tipoConteudo && <div className="flex gap-2"><b className="w-20 font-extrabold shrink-0">{t('previewTipo')}</b><span className="text-[#47566e]">{r.tipoConteudo}</span></div>}
                      {r.ambitoTerritorial && <div className="flex gap-2"><b className="w-20 font-extrabold shrink-0">{t('previewAmbito')}</b><span className="text-[#47566e]">{r.ambitoTerritorial}</span></div>}
                    </div>
                  </div>
                </div>
                <div className="px-[18px] pb-4">
                  <button
                    onClick={handleDelete}
                    className="w-full mt-2 bg-red-50 border border-red-200 text-red-700 py-2 rounded-[10px] font-bold text-sm hover:bg-red-100 transition-colors"
                  >
                    {t('viewDeleteBtn')}
                  </button>
                </div>
              </aside>
            </div>
          </>
        )}

        <Toast toast={toast} onClose={hideToast} />
      </div>
    );
  }

  /* ══════════════════════════════════════════════════════════════════
     EDIT / CREATE VIEW
  ══════════════════════════════════════════════════════════════════ */
  return (
    <div className="max-w-[1400px] mx-auto pb-24">
      <Breadcrumb />

      <div className="flex justify-between gap-5 items-end mb-8">
        <div>
          <h1 className="text-[32px] tracking-[-0.03em] text-[#081933] font-bold m-0 mb-1">
            {viewMode === 'create' ? t('createTitle') : t('editTitle')}
          </h1>
          <p className="text-[#55657d] font-semibold m-0">
            {viewMode === 'create'
              ? t('createSubtitle')
              : t('editSubtitle', { titulo: selectedResource?.titulo || selectedId || '' })}
          </p>
        </div>
        <button
          onClick={viewMode === 'edit' && selectedId ? () => goView(selectedId) : goList}
          className="border border-[#cbd5e1] bg-white text-[#14304f] py-[11px] px-4 rounded-[10px] font-extrabold flex items-center gap-2 hover:bg-[#f5f8fc]"
        >
          ← {viewMode === 'edit' ? t('backToView') : t('btnCancel')}
        </button>
      </div>

      {/* Tabs */}
      <nav className="flex gap-[22px] border-b border-[#dfe7f0] mb-7 overflow-auto">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`border-0 bg-transparent text-[#34445d] font-extrabold flex gap-[9px] items-center px-1 pb-4 border-b-[3px] whitespace-nowrap ${
              activeTab === tab.key ? 'text-[#4f46e5] border-b-[#4f46e5]' : 'border-b-transparent'
            }`}
          >
            <span className="w-6 h-6 rounded-full border-[1.5px] border-current grid place-items-center text-[13px]">
              {tab.icon}
            </span>
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="grid grid-cols-[minmax(0,1fr)_430px] gap-[22px] items-start max-[1060px]:grid-cols-1">
        {/* Form */}
        <section className="bg-white border border-[#dfe7f0] rounded-[18px] shadow-[0_12px_34px_rgba(12,29,54,0.08)] p-[26px]">

          {/* ── Tab 1: Identificação ── */}
          {activeTab === 'identificacao' && (
            <>
              <h2 className="flex items-center gap-3 text-[#4f46e5] text-2xl tracking-[-0.02em] m-0 mb-6">
                <span className="w-7 h-7 border-2 border-[#4f46e5] rounded-full grid place-items-center text-[15px]">1</span>
                {t('tabIdentificacao')}
              </h2>
              <div className="grid grid-cols-2 gap-x-[22px] gap-y-[18px] max-[1060px]:grid-cols-1">
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldEstado')}</label>
                  <select value={formData.estado || 'ATIVO'} onChange={(e) => updateField('estado', e.target.value as EstadoRecurso)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]">
                    <option value="ATIVO">{t('optionAtivo')}</option>
                    <option value="RASCUNHO">{t('optionRascunho')}</option>
                    <option value="INATIVO">{t('optionInativo')}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldIdioma')}</label>
                  <select value={formData.idioma || 'PT'} onChange={(e) => updateField('idioma', e.target.value as Idioma)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]">
                    <option value="PT">{t('optionPortugues')}</option>
                    <option value="EN">{t('optionEnglish')}</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldTituloPublico')} *</label>
                  <input value={formData.titulo} onChange={(e) => updateField('titulo', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" required />
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldSigla')}</label>
                  <input value={formData.sigla || ''} onChange={(e) => updateField('sigla', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" />
                </div>
                <div className="col-span-2">
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldDescricaoCurta')}</label>
                  <textarea value={formData.descricaoCurta || ''} onChange={(e) => updateField('descricaoCurta', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[120px] text-[#172846] resize-y" rows={3} />
                </div>
                <div className="col-span-2">
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldUseEsteRecursoPara')}</label>
                  <textarea value={formData.useEsteRecursoPara || ''} onChange={(e) => updateField('useEsteRecursoPara', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[120px] text-[#172846] resize-y" rows={3} />
                </div>
              </div>
            </>
          )}

          {/* ── Tab 2: Classificação ── */}
          {activeTab === 'classificacao' && (
            <>
              <h2 className="flex items-center gap-3 text-[#4f46e5] text-2xl tracking-[-0.02em] m-0 mb-6">
                <span className="w-7 h-7 border-2 border-[#4f46e5] rounded-full grid place-items-center text-[15px]">2</span>
                {t('tabClassificacao')}
              </h2>
              <div className="grid grid-cols-2 gap-x-[22px] gap-y-[18px] max-[1060px]:grid-cols-1">
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldTipoConteudo')}</label>
                  <select value={formData.tipoConteudo || ''} onChange={(e) => updateField('tipoConteudo', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]">
                    <option value="">{t('selectPlaceholder')}</option>
                    {(tipoConteudoOptions || []).map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.labelPt}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldSistemaFonte')}</label>
                  <div className="border border-[#ccd6e4] rounded-[10px] p-3 max-h-[200px] overflow-y-auto text-gray-700">
                    {(sistemasFonteOptions || []).map((opt) => (
                      <label key={opt.value} className="flex items-center gap-2 py-0.5 cursor-pointer text-sm">
                        <input type="checkbox" checked={(formData.sistemaFonte || []).includes(opt.value)}
                          onChange={() => toggleArrayValue('sistemaFonte', opt.value)} />
                        {opt.labelPt}
                      </label>
                    ))}
                    {!sistemasFonteOptions && <span className="text-sm text-gray-400">{t('loadingOptions')}</span>}
                  </div>
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldAmbitoTerritorial')}</label>
                  <select value={formData.ambitoTerritorial || ''} onChange={(e) => updateField('ambitoTerritorial', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]">
                    <option value="">{t('selectPlaceholder')}</option>
                    {(ambitoTerritorialOptions || []).map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.labelPt}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldTemas')}</label>
                  <div className="border border-[#ccd6e4] rounded-[10px] p-3 max-h-[200px] overflow-y-auto text-gray-700">
                    {(temasOptions || []).map((opt) => (
                      <label key={opt.value} className="flex items-center gap-2 py-0.5 cursor-pointer text-sm">
                        <input type="checkbox" checked={(formData.temas || []).includes(opt.value)}
                          onChange={() => toggleArrayValue('temas', opt.value)} />
                        {opt.labelPt}
                      </label>
                    ))}
                    {!temasOptions && <span className="text-sm text-gray-400">{t('loadingOptions')}</span>}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ── Tab 3: Pesquisa ── */}
          {activeTab === 'pesquisa' && (
            <>
              <h2 className="flex items-center gap-3 text-[#4f46e5] text-2xl tracking-[-0.02em] m-0 mb-6">
                <span className="w-7 h-7 border-2 border-[#4f46e5] rounded-full grid place-items-center text-[15px]">3</span>
                {t('tabPesquisa')}
              </h2>
              <div className="space-y-[18px]">
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldPublicoAlvo')}</label>
                  <div className="border border-[#ccd6e4] rounded-[10px] p-3 max-h-[200px] overflow-y-auto text-gray-700">
                    {(publicosAlvoOptions || []).map((opt) => (
                      <label key={opt.value} className="flex items-center gap-2 py-0.5 cursor-pointer text-sm">
                        <input type="checkbox" checked={(formData.publicoAlvo || []).includes(opt.value)}
                          onChange={() => toggleArrayValue('publicoAlvo', opt.value)} />
                        {opt.labelPt}
                      </label>
                    ))}
                    {!publicosAlvoOptions && <span className="text-sm text-gray-400">{t('loadingOptions')}</span>}
                  </div>
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldNecessidades')}</label>
                  <input value={formData.necessidadesUtilizador?.join('; ') || ''} onChange={(e) => updateArrayField('necessidadesUtilizador', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder={t('fieldNecessidadesHint')} />
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldPerguntasAssociadas')}</label>
                  <input value={formData.perguntasAssociadas?.join('; ') || ''} onChange={(e) => updateArrayField('perguntasAssociadas', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder={t('fieldPerguntasHint')} />
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldPalavrasChave')}</label>
                  <input value={formData.palavrasChave?.join('; ') || ''} onChange={(e) => updateArrayField('palavrasChave', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder={t('fieldPalavrasChaveHint')} />
                </div>
              </div>
            </>
          )}

          {/* ── Tab 4: Links ── */}
          {activeTab === 'links' && (
            <>
              <h2 className="flex items-center gap-3 text-[#4f46e5] text-2xl tracking-[-0.02em] m-0 mb-6">
                <span className="w-7 h-7 border-2 border-[#4f46e5] rounded-full grid place-items-center text-[15px]">4</span>
                {t('tabLinks')}
              </h2>
              <div className="grid grid-cols-2 gap-x-[22px] gap-y-[18px] max-[1060px]:grid-cols-1">
                <div className="col-span-2">
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldLinkPrincipal')}</label>
                  <input value={formData.linkPrincipal || ''} onChange={(e) => updateField('linkPrincipal', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder="https://" type="url" />
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldLinkMapa')}</label>
                  <input value={formData.linkMapa || ''} onChange={(e) => updateField('linkMapa', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder="https://" type="url" />
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldLinkDownload')}</label>
                  <input value={formData.linkDownload || ''} onChange={(e) => updateField('linkDownload', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder="https://" type="url" />
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldLinkMetadados')}</label>
                  <input value={formData.linkMetadados || ''} onChange={(e) => updateField('linkMetadados', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder="https://" type="url" />
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldLinkApiServico')}</label>
                  <input value={formData.linkApiServico || ''} onChange={(e) => updateField('linkApiServico', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder="https://" type="url" />
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldLinkDocumentacao')}</label>
                  <input value={formData.linkDocumentacao || ''} onChange={(e) => updateField('linkDocumentacao', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder="https://" type="url" />
                </div>
              </div>
            </>
          )}

          {/* ── Tab 5: Dados ── */}
          {activeTab === 'dados' && (
            <>
              <h2 className="flex items-center gap-3 text-[#4f46e5] text-2xl tracking-[-0.02em] m-0 mb-6">
                <span className="w-7 h-7 border-2 border-[#4f46e5] rounded-full grid place-items-center text-[15px]">5</span>
                {t('tabDados')}
              </h2>
              <div className="space-y-[18px]">
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldDisponibilidade')}</label>
                  <input value={formData.disponibilidadeAcesso?.join('; ') || ''} onChange={(e) => updateArrayField('disponibilidadeAcesso', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder={t('fieldDisponibilidadeHint')} />
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldPrioridade')}</label>
                  <select value={formData.prioridade || 'MEDIA'} onChange={(e) => updateField('prioridade', e.target.value as Prioridade)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]">
                    <option value="ALTA">{t('optionPrioridadeAlta')}</option>
                    <option value="MEDIA">{t('optionPrioridadeMedia')}</option>
                    <option value="BAIXA">{t('optionPrioridadeBaixa')}</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {/* ── Tab 6: Apresentação ── */}
          {activeTab === 'apresentacao' && (
            <>
              <h2 className="flex items-center gap-3 text-[#4f46e5] text-2xl tracking-[-0.02em] m-0 mb-6">
                <span className="w-7 h-7 border-2 border-[#4f46e5] rounded-full grid place-items-center text-[15px]">6</span>
                {t('tabApresentacao')}
              </h2>
              <div className="space-y-[18px]">
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldBadge')}</label>
                  <input value={formData.badgeTexto || ''} onChange={(e) => updateField('badgeTexto', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder={t('fieldBadgeHint')} />
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldImagemUrl')}</label>
                  <input value={formData.imagemUrl || ''} onChange={(e) => updateField('imagemUrl', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder="https://" type="url" />
                  <p className="helper text-[#697992] text-[13px] mt-[6px]">{t('fieldImagemUrlHint')}</p>
                </div>
                <div>
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('fieldImagemAltText')}</label>
                  <input value={formData.imagemAltText || ''} onChange={(e) => updateField('imagemAltText', e.target.value)}
                    className="w-full border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846]" placeholder={t('fieldImagemAltTextHint')} />
                </div>

                {/* Image Upload */}
                <div className="border-t border-[#dfe7f0] pt-5 mt-5">
                  <label className="block font-extrabold mb-[7px] text-[#172846]">{t('imageUploadLabel')}</label>
                  <div className="flex gap-3 items-center">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setUploadingFile(e.target.files?.[0] || null)}
                      className="flex-1 border border-[#ccd6e4] rounded-[10px] px-[14px] py-3 min-h-[48px] text-[#172846] bg-white file:mr-3 file:border-0 file:bg-[#4f46e5] file:text-white file:px-3 file:py-1 file:rounded-md file:font-bold file:cursor-pointer"
                    />
                    <button
                      className="bg-[#155d37] text-white border border-[#155d37] rounded-[10px] px-4 py-3 font-extrabold disabled:opacity-50"
                      disabled={!uploadingFile || isUploading}
                      onClick={async () => {
                        if (!uploadingFile) return;
                        setIsUploading(true);
                        try {
                          await catalogImagesApi.uploadImage(uploadingFile);
                          mutateImages();
                          setUploadingFile(null);
                          showToast(t('imageUploadSuccess'));
                        } catch {
                          showToast(t('imageUploadError'));
                        } finally {
                          setIsUploading(false);
                        }
                      }}
                    >
                      {isUploading ? t('imageUploading') : t('imageUploadBtn')}
                    </button>
                  </div>
                </div>

                {/* Image Gallery */}
                <div className="border-t border-[#dfe7f0] pt-5 mt-5">
                  <div className="flex justify-between items-center mb-3">
                    <label className="block font-extrabold text-[#172846]">{t('imageGalleryLabel')}</label>
                    {imageData && imageData.totalPages > 1 && (
                      <div className="flex gap-2">
                        <button
                          className="text-sm px-3 py-1 border border-[#ccd6e4] rounded-lg font-bold disabled:opacity-30"
                          disabled={imagePage === 0}
                          onClick={() => setImagePage(p => p - 1)}
                        >{t('btnPrevious')}</button>
                        <span className="text-sm py-1 text-[#64748b]">{imagePage + 1} / {imageData.totalPages}</span>
                        <button
                          className="text-sm px-3 py-1 border border-[#ccd6e4] rounded-lg font-bold disabled:opacity-30"
                          disabled={imagePage >= imageData.totalPages - 1}
                          onClick={() => setImagePage(p => p + 1)}
                        >{t('btnNext')}</button>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {imageData?.content?.map((img: CatalogImage) => (
                      <div key={img.id} className="relative border border-[#dfe7f0] rounded-xl overflow-hidden bg-[#edf2f7] group">
                        <img
                          src={catalogImagesApi.getImageFileUrl(img.id)}
                          alt={img.originalFilename}
                          className="w-full h-28 object-cover"
                          loading="lazy"
                        />
                        <button
                          className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100"
                          onClick={() => updateField('imagemUrl', catalogImagesApi.getImageFileUrl(img.id))}
                          title={t('imageUseBtn')}
                        >
                          <span className="bg-white text-[#4f46e5] font-extrabold px-3 py-1 rounded-full text-xs">{t('imageUseBtn')}</span>
                        </button>
                        <button
                          className="absolute top-1 right-1 bg-white/90 hover:bg-red-50 text-red-600 rounded-full w-6 h-6 grid place-items-center text-xs font-black opacity-0 group-hover:opacity-100 transition-all"
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (confirm(`${t('btnDelete')} "${img.originalFilename}"?`)) {
                              await catalogImagesApi.deleteImage(img.id);
                              mutateImages();
                              showToast(t('imageDeleteSuccess'));
                            }
                          }}
                          title={t('btnDelete')}
                        >×</button>
                        <div className="p-2 text-xs text-[#64748b] truncate" title={img.originalFilename}>
                          {img.originalFilename}
                        </div>
                      </div>
                    ))}
                  </div>
                  {(!imageData || imageData.content?.length === 0) && (
                    <p className="text-[#64748b] text-sm py-4 text-center">{t('imageNone')}</p>
                  )}
                </div>
              </div>
            </>
          )}
        </section>

        {/* Live Preview Panel */}
        <aside className="bg-white border border-[#dfe7f0] rounded-[18px] shadow-[0_12px_34px_rgba(12,29,54,0.08)] sticky top-5 overflow-hidden">
          <div className="p-[18px] border-b border-[#dfe7f0]">
            <h3 className="m-0 text-base font-bold text-[#10213b]">{t('previewResultTitle')}</h3>
            <p className="mt-[2px] text-[13px] text-[#687991]">{t('previewResultSubtitle')}</p>
          </div>

          <div className="m-[18px] border border-[#dfe7f0] rounded-2xl overflow-hidden bg-white">
            <div className="h-[210px] relative overflow-hidden bg-[#edf2f7]">
              {formData.badgeTexto && (
                <span className="absolute right-[10px] top-[10px] bg-white text-[#4f46e5] font-black py-[7px] px-[10px] rounded-full border border-[#e4e9f2] text-xs">
                  {formData.badgeTexto}
                </span>
              )}
              {formData.imagemUrl && (
                <img src={formData.imagemUrl} alt={formData.imagemAltText || ''} className="w-full h-full object-cover" />
              )}
            </div>
            <div className="p-[18px]">
              <h2 className="text-[22px] leading-[1.12] m-0 mb-[10px] text-[#10213b]">
                {formData.titulo || t('previewTitlePlaceholder')}
              </h2>
              <p className="text-[#43536a] m-0 mb-4 text-sm">
                {formData.descricaoCurta || t('previewDescPlaceholder')}
              </p>
              <div className="grid gap-3 my-4">
                <div className="grid grid-cols-[32px_1fr_1fr] gap-2 items-center text-[13px] text-gray-700">
                  <span>▦</span><b className="font-extrabold">{t('previewTema')}</b>
                  <span className="text-[#47566e]">{formData.temas?.[0] || '—'}</span>
                </div>
                <div className="grid grid-cols-[32px_1fr_1fr] gap-2 items-center text-[13px] text-gray-700">
                  <span>◈</span><b className="font-extrabold">{t('previewTipo')}</b>
                  <span className="text-[#47566e]">{formData.tipoConteudo || '—'}</span>
                </div>
                <div className="grid grid-cols-[32px_1fr_1fr] gap-2 items-center text-[13px] text-gray-700">
                  <span>♙</span><b className="font-extrabold">{t('previewFonte')}</b>
                  <span className="text-[#47566e]">{formData.sistemaFonte?.[0] || '—'}</span>
                </div>
                <div className="grid grid-cols-[32px_1fr_1fr] gap-2 items-center text-[13px] text-gray-700">
                  <span>⌘</span><b className="font-extrabold">{t('previewAmbito')}</b>
                  <span className="text-[#47566e]">{formData.ambitoTerritorial || '—'}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-[10px] mt-4">
                {formData.linkPrincipal && (
                  <a href={formData.linkPrincipal} target="_blank" rel="noopener" className="col-span-full border border-[#cbd5e1] bg-white text-[#14304f] py-[11px] px-4 rounded-[10px] font-extrabold inline-flex items-center gap-2 justify-center no-underline">{t('previewOpenMain')}</a>
                )}
                {formData.linkMapa && (
                  <a href={formData.linkMapa} target="_blank" rel="noopener" className="border border-[#cbd5e1] bg-white text-[#14304f] py-[11px] px-4 rounded-[10px] font-extrabold inline-flex items-center gap-2 justify-center no-underline text-sm">{t('previewViewMap')}</a>
                )}
                {formData.linkDownload && (
                  <a href={formData.linkDownload} target="_blank" rel="noopener" className="border border-[#cbd5e1] bg-white text-[#14304f] py-[11px] px-4 rounded-[10px] font-extrabold inline-flex items-center gap-2 justify-center no-underline text-sm">{t('previewDownload')}</a>
                )}
              </div>
            </div>
          </div>

          <div className="px-[18px] py-4 border-t border-[#dfe7f0]">
            <h4 className="m-0 mb-[10px] text-[15px] font-bold text-[#10213b]">{t('previewKeywords')}</h4>
            <div className="flex gap-2 flex-wrap">
              {formData.palavrasChave?.length ? formData.palavrasChave.map((kw, i) => (
                <span key={i} className="inline-flex items-center bg-[#f3f6fa] border border-[#dfe7f0] text-[#34445d] rounded-lg py-[7px] px-[10px] text-[13px] font-extrabold">{kw}</span>
              )) : <span className="text-[#687991] text-[13px]">{t('previewNoKeywords')}</span>}
            </div>
          </div>

          <div className="px-[18px] py-4 border-t border-[#dfe7f0]">
            <h4 className="m-0 mb-[10px] text-[15px] font-bold text-[#10213b]">{t('previewPublico')}</h4>
            <div className="flex gap-2 flex-wrap">
              {formData.publicoAlvo?.length ? formData.publicoAlvo.map((a, i) => (
                <span key={i} className="inline-flex items-center bg-[#f3f6fa] border border-[#dfe7f0] text-[#34445d] rounded-lg py-[7px] px-[10px] text-[13px] font-extrabold">{a}</span>
              )) : <span className="text-[#687991] text-[13px]">{t('previewNoPublico')}</span>}
            </div>
          </div>
        </aside>
      </div>

      {/* Footer actions */}
      <div className="border-t border-[#dfe7f0] pt-4 mt-6 flex items-center gap-[14px]">
        {/* Navigation — left */}
        <button
          onClick={() => setActiveTab(TABS[Math.max(0, activeTabIdx - 1)].key)}
          disabled={activeTabIdx === 0}
          className="border border-[#cbd5e1] bg-white text-[#14304f] py-[11px] px-4 rounded-[10px] font-extrabold flex items-center gap-2 disabled:opacity-50"
        >
          {t('btnPrevious')}
        </button>
        <button
          onClick={() => setActiveTab(TABS[Math.min(TABS.length - 1, activeTabIdx + 1)].key)}
          disabled={activeTabIdx === TABS.length - 1}
          className="border border-[#cbd5e1] bg-white text-[#14304f] py-[11px] px-4 rounded-[10px] font-extrabold flex items-center gap-2 disabled:opacity-50"
        >
          {t('btnNext')}
        </button>

        <div className="flex-1" />

        {/* Actions — right */}
        <button
          onClick={viewMode === 'edit' && selectedId ? () => goView(selectedId) : goList}
          className="border border-[#cbd5e1] bg-white text-[#14304f] py-[11px] px-4 rounded-[10px] font-extrabold"
        >
          {t('btnCancel')}
        </button>
        <button
          onClick={() => handleSave(true)}
          disabled={isSaving}
          className="border border-[#cbd5e1] bg-white text-[#14304f] py-[11px] px-4 rounded-[10px] font-extrabold disabled:opacity-50"
        >
          {t('btnSaveDraft')}
        </button>
        <button
          onClick={() => handleSave(false)}
          disabled={isSaving}
          className="bg-[#4f46e5] border-[#4f46e5] text-white py-[11px] px-4 rounded-[10px] font-extrabold disabled:opacity-50"
        >
          {isSaving ? t('btnSaving') : t('btnSave')}
        </button>
        {viewMode === 'edit' && selectedId && (
          <button
            onClick={handleDelete}
            className="bg-red-600 border-red-600 text-white py-[11px] px-4 rounded-[10px] font-extrabold"
          >
            {t('btnDelete')}
          </button>
        )}
      </div>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}
