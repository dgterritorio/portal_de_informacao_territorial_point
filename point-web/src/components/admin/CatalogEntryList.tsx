import React, { useEffect, useState, useCallback } from 'react';
import {
  RichCatalogEntry,
  adminGetCatalogEntries,
  adminUpdateCatalogEntryStatus,
} from '@/lib/catalogApi';

interface CatalogEntryListProps {
  onView: (id: number) => void;
  onEdit: (id: number) => void;
  onCreate: () => void;
}

type EstadoFilter = '' | 'Ativo' | 'Inativo' | 'Rascunho';

function estadoPillClass(estado: RichCatalogEntry['estadoEntrada']): string {
  switch (estado) {
    case 'Ativo':
      return 'bg-green-100 text-green-800 border border-green-200';
    case 'Inativo':
      return 'bg-gray-100 text-gray-600 border border-gray-200';
    case 'Rascunho':
      return 'bg-yellow-100 text-yellow-800 border border-yellow-200';
    default:
      return 'bg-gray-100 text-gray-600 border border-gray-200';
  }
}

const ESTADO_CYCLE: RichCatalogEntry['estadoEntrada'][] = ['Ativo', 'Inativo', 'Rascunho'];

function nextEstado(current: RichCatalogEntry['estadoEntrada']): RichCatalogEntry['estadoEntrada'] {
  const idx = ESTADO_CYCLE.indexOf(current);
  return ESTADO_CYCLE[(idx + 1) % ESTADO_CYCLE.length];
}

export const CatalogEntryList: React.FC<CatalogEntryListProps> = ({ onView, onEdit, onCreate }) => {
  const [entries, setEntries] = useState<RichCatalogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters (client-side)
  const [searchText, setSearchText] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<EstadoFilter>('');
  const [tipoRecursoFilter, setTipoRecursoFilter] = useState('');

  // Status toggle loading map
  const [togglingIds, setTogglingIds] = useState<Set<number>>(new Set());

  // Per-row error messages shown after a failed status toggle
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminGetCatalogEntries();
      setEntries(data);
    } catch {
      setError('Erro ao carregar entradas. Verifique a sua ligação e tente novamente.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  // Derive unique tipoRecurso values for filter dropdown
  const tipoRecursoOptions = Array.from(
    new Set(entries.map(e => e.tipoRecurso).filter((t): t is string => Boolean(t)))
  ).sort();

  // Apply client-side filters
  const filtered = entries.filter(entry => {
    if (estadoFilter && entry.estadoEntrada !== estadoFilter) return false;
    if (tipoRecursoFilter && entry.tipoRecurso !== tipoRecursoFilter) return false;
    if (searchText) {
      const q = searchText.toLowerCase();
      const inTitulo = entry.titulo?.toLowerCase().includes(q);
      const inSigla = entry.sigla?.toLowerCase().includes(q);
      const inCatalogId = entry.catalogId?.toLowerCase().includes(q);
      if (!inTitulo && !inSigla && !inCatalogId) return false;
    }
    return true;
  });

  const handleToggleEstado = async (entry: RichCatalogEntry) => {
    const newEstado = nextEstado(entry.estadoEntrada);
    setTogglingIds(prev => new Set(prev).add(entry.id));
    try {
      const updated = await adminUpdateCatalogEntryStatus(entry.id, { estadoEntrada: newEstado });
      setEntries(prev => prev.map(e => (e.id === updated.id ? updated : e)));
    } catch {
      // Entry stays unchanged in state; show a transient error for this row
      setRowErrors(prev => ({ ...prev, [entry.id]: 'Erro ao atualizar estado' }));
      setTimeout(() => {
        setRowErrors(prev => {
          const next = { ...prev };
          delete next[entry.id];
          return next;
        });
      }, 3000);
    } finally {
      setTogglingIds(prev => {
        const next = new Set(prev);
        next.delete(entry.id);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-4 border-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <p className="text-red-700 font-medium mb-3">{error}</p>
        <button
          onClick={fetchEntries}
          className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-4 flex-wrap">
        <h2 className="text-lg font-semibold text-gray-900">Entradas do Catálogo</h2>
        <button
          onClick={onCreate}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-1.5"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nova entrada
        </button>
      </div>

      {/* Controls row */}
      <div className="px-5 py-3 bg-gray-50 border-b border-gray-100 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input
            type="text"
            placeholder="Pesquisar por título, sigla ou ID..."
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          />
        </div>

        <select
          value={estadoFilter}
          onChange={e => setEstadoFilter(e.target.value as EstadoFilter)}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos os estados</option>
          <option value="Ativo">Ativo</option>
          <option value="Inativo">Inativo</option>
          <option value="Rascunho">Rascunho</option>
        </select>

        <select
          value={tipoRecursoFilter}
          onChange={e => setTipoRecursoFilter(e.target.value)}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos os tipos</option>
          {tipoRecursoOptions.map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>

        <span className="text-xs text-gray-400 ml-auto">
          {filtered.length} de {entries.length} entradas
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">
              <th className="px-4 py-3 w-16">ID</th>
              <th className="px-4 py-3">Título</th>
              <th className="px-4 py-3 w-24">Sigla</th>
              <th className="px-4 py-3 w-32">Tipo</th>
              <th className="px-4 py-3 w-32">Tema</th>
              <th className="px-4 py-3 w-24">Prioridade</th>
              <th className="px-4 py-3 w-28">Estado</th>
              <th className="px-4 py-3 w-36 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-gray-400 text-sm">
                  Nenhuma entrada encontrada.
                </td>
              </tr>
            )}
            {filtered.map((entry, idx) => (
              <tr
                key={entry.id}
                className={`hover:bg-blue-50/30 transition-colors cursor-pointer ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'}`}
                onClick={() => onView(entry.id)}
              >
                <td className="px-4 py-3 text-gray-400 font-mono text-xs">
                  {entry.catalogId || `#${entry.id}`}
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-900 leading-snug">{entry.titulo}</div>
                  {entry.designacaoCompleta && (
                    <div className="text-xs text-gray-400 mt-0.5 truncate max-w-[280px]">
                      {entry.designacaoCompleta}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-600 text-xs">{entry.sigla || '—'}</td>
                <td className="px-4 py-3 text-gray-600 text-xs">{entry.tipoRecurso || '—'}</td>
                <td className="px-4 py-3 text-gray-600 text-xs">{entry.temaPrincipal || '—'}</td>
                <td className="px-4 py-3 text-gray-600 text-xs">{entry.prioridadeResultados || '—'}</td>
                <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => handleToggleEstado(entry)}
                    disabled={togglingIds.has(entry.id)}
                    title="Clique para alternar estado"
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium cursor-pointer transition-opacity hover:opacity-70 disabled:opacity-40 disabled:cursor-not-allowed ${estadoPillClass(entry.estadoEntrada)}`}
                  >
                    {togglingIds.has(entry.id) ? (
                      <span className="animate-spin mr-1 w-3 h-3 border border-current rounded-full border-t-transparent inline-block" />
                    ) : null}
                    {entry.estadoEntrada}
                  </button>
                  {rowErrors[entry.id] && (
                    <p className="text-xs text-red-400 mt-1">{rowErrors[entry.id]}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => onView(entry.id)}
                      className="bg-gray-50 text-gray-600 border border-gray-200 px-3 py-1 rounded-lg text-xs font-medium hover:bg-gray-100 transition-colors"
                    >
                      Ver
                    </button>
                    <button
                      onClick={() => onEdit(entry.id)}
                      className="bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-lg text-xs font-medium hover:bg-blue-100 transition-colors"
                    >
                      Editar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
