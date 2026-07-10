import React, { useEffect, useState } from 'react';
import { RichCatalogEntry, adminGetCatalogEntry } from '@/lib/catalogApi';
import { CatalogResultCard } from '@/components/CatalogResultCard';

interface CatalogEntryViewerProps {
  entryId: number;
  onEdit: () => void;
  onBack: () => void;
}

function estadoPillClass(estado: RichCatalogEntry['estadoEntrada']): string {
  switch (estado) {
    case 'Ativo': return 'bg-green-100 text-green-800 border border-green-200';
    case 'Inativo': return 'bg-gray-100 text-gray-600 border border-gray-200';
    case 'Rascunho': return 'bg-yellow-100 text-yellow-800 border border-yellow-200';
    default: return 'bg-gray-100 text-gray-600 border border-gray-200';
  }
}

const ViewSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
    <div className="px-5 py-3 bg-gray-50 border-b border-gray-100">
      <h3 className="font-sans text-xs font-bold text-gray-500 uppercase tracking-wider">{title}</h3>
    </div>
    <dl className="divide-y divide-gray-50 px-5">{children}</dl>
  </div>
);

interface ViewFieldProps {
  label: string;
  value?: string | string[] | null | boolean;
  mono?: boolean;
  link?: boolean;
}
const ViewField: React.FC<ViewFieldProps> = ({ label, value, mono, link }) => {
  if (value === undefined || value === null || value === '' || value === false) return null;
  if (Array.isArray(value) && value.length === 0) return null;
  return (
    <div className="py-3 grid grid-cols-[160px_1fr] gap-4">
      <dt className="text-xs font-medium text-gray-500 pt-0.5 self-start">{label}</dt>
      <dd className={`text-sm text-gray-900 ${mono ? 'font-mono text-xs' : ''}`}>
        {Array.isArray(value) ? (
          <div className="flex flex-wrap gap-1.5">
            {value.map((v, i) => (
              <span key={i} className="bg-blue-50 text-blue-700 text-xs px-2.5 py-0.5 rounded-full border border-blue-100">{v}</span>
            ))}
          </div>
        ) : link && typeof value === 'string' ? (
          <a href={value} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline break-all">
            {value}
          </a>
        ) : typeof value === 'boolean' ? (
          <span className="text-green-700 font-medium">Sim</span>
        ) : value}
      </dd>
    </div>
  );
};

export const CatalogEntryViewer: React.FC<CatalogEntryViewerProps> = ({ entryId, onEdit, onBack }) => {
  const [entry, setEntry] = useState<RichCatalogEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    adminGetCatalogEntry(entryId)
      .then(e => { if (e) setEntry(e); else setError('Entrada não encontrada.'); })
      .catch(() => setError('Erro ao carregar a entrada. Tente novamente.'))
      .finally(() => setLoading(false));
  }, [entryId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-4 border-blue-600" />
      </div>
    );
  }

  if (error || !entry) {
    return (
      <div className="p-10 text-center">
        <p className="text-red-500 mb-4">{error ?? 'Entrada não encontrada.'}</p>
        <button onClick={onBack} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm">
          Voltar à lista
        </button>
      </div>
    );
  }

  const hasClassification = entry.temaPrincipal || entry.tipoRecurso || entry.sistemaFonte?.length
    || entry.ambitoTerritorial || entry.publicoAlvo?.length
    || entry.necessidadesAcoes?.length || entry.disponibilidadeAcesso?.length;

  const hasSearch = entry.questoesAssociadas?.length || entry.palavrasChave?.length;

  const hasLinks = entry.linkPrincipal || entry.linkMapa || entry.linkDownload
    || entry.linkMetadados || entry.linkApiWebservice || entry.linkDocumentacao;

  const hasPresentation = entry.badgeTexto || entry.imagemUrl;

  return (
    <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div>
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 mb-3 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Catálogo
          </button>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-gray-900">{entry.titulo}</h1>
            {entry.sigla && (
              <span className="text-sm font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{entry.sigla}</span>
            )}
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${estadoPillClass(entry.estadoEntrada)}`}>
              {entry.estadoEntrada}
            </span>
            {entry.featuredOnHome && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">
                ★ Destaque
              </span>
            )}
          </div>
          {entry.catalogId && (
            <p className="text-xs text-gray-400 font-mono mt-1">{entry.catalogId}</p>
          )}
        </div>

        <button
          onClick={onEdit}
          className="flex-shrink-0 flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          Editar
        </button>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] xl:grid-cols-[1fr_340px] gap-6">

        {/* Left: data sections */}
        <div className="flex flex-col gap-4">

          <ViewSection title="Identificação">
            {entry.designacaoCompleta && <ViewField label="Designação completa" value={entry.designacaoCompleta} />}
            <ViewField label="Descrição curta" value={entry.descricaoCurta} />
            <ViewField label="Use este recurso para" value={entry.useEstRecursoPara} />
          </ViewSection>

          {hasClassification && (
            <ViewSection title="Classificação">
              <ViewField label="Tipo de recurso" value={entry.tipoRecurso} />
              <ViewField label="Tema principal" value={entry.temaPrincipal} />
              <ViewField label="Sistema fonte" value={entry.sistemaFonte} />
              <ViewField label="Âmbito territorial" value={entry.ambitoTerritorial} />
              <ViewField label="Público-alvo" value={entry.publicoAlvo} />
              <ViewField label="Necessidades / ações" value={entry.necessidadesAcoes} />
              <ViewField label="Disponibilidade / acesso" value={entry.disponibilidadeAcesso} />
            </ViewSection>
          )}

          {hasSearch && (
            <ViewSection title="Pesquisa">
              <ViewField label="Questões associadas" value={entry.questoesAssociadas} />
              <ViewField label="Palavras-chave" value={entry.palavrasChave} />
            </ViewSection>
          )}

          {hasLinks && (
            <ViewSection title="Links">
              <ViewField label="Link principal" value={entry.linkPrincipal} link />
              <ViewField label="Link mapa" value={entry.linkMapa} link />
              <ViewField label="Link download" value={entry.linkDownload} link />
              <ViewField label="Link metadados" value={entry.linkMetadados} link />
              <ViewField label="API / Webservice" value={entry.linkApiWebservice} />
              <ViewField label="Link documentação" value={entry.linkDocumentacao} link />
            </ViewSection>
          )}

          <ViewSection title="Manutenção">
            <ViewField label="Catalog ID" value={entry.catalogId} mono />
            <ViewField label="Língua" value={entry.language} />
            <ViewField label="Persona" value={entry.persona} />
            <ViewField label="Prioridade" value={entry.prioridadeResultados} />
            <ViewField label="Ordem de apresentação" value={String(entry.displayOrder ?? 0)} />
            <ViewField label="Destaque na home" value={entry.featuredOnHome} />
          </ViewSection>

          {hasPresentation && (
            <ViewSection title="Apresentação">
              <ViewField label="Texto do badge" value={entry.badgeTexto} />
              <ViewField label="URL da imagem" value={entry.imagemUrl} link />
              <ViewField label="Alt da imagem" value={entry.textoAlternativoImagem} />
            </ViewSection>
          )}
        </div>

        {/* Right: card preview (sticky) */}
        <div className="flex flex-col gap-3 lg:sticky lg:top-6 self-start">
          <div className="bg-gray-900 rounded-xl p-4">
            <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-3">Pré-visualização</p>
            <CatalogResultCard entry={entry} compact={false} />
          </div>
          <div className="bg-gray-800 rounded-xl p-4">
            <p className="text-xs text-gray-400 font-medium mb-2">Compact</p>
            <CatalogResultCard entry={entry} compact={true} />
          </div>
          <button
            onClick={onEdit}
            className="w-full flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Editar esta entrada
          </button>
        </div>

      </div>
    </div>
  );
};
