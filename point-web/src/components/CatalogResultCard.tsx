import React from 'react';
import { useTranslations } from 'next-intl';
import { RichCatalogEntry } from '@/lib/catalogApi';
import { getCatalogThumbnail } from '@/utils/catalogThumbnail';

export interface CatalogResultCardProps {
  entry: RichCatalogEntry;
  compact?: boolean; // smaller layout for grid view (default false = full size for preview)
}

interface ActionButton {
  label: string;
  href: string;
  style: string;
  iconType: 'file' | 'globe' | 'book' | 'external-link' | 'map' | 'download';
}

function ButtonIcon({ type }: { type: ActionButton['iconType'] }) {
  const cls = "shrink-0";
  const props = { width: 11, height: 11, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.5, className: cls, 'aria-hidden': true as const };
  switch (type) {
    case 'file':
      return <svg {...props}><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>;
    case 'globe':
      return <svg {...props}><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>;
    case 'book':
      return <svg {...props}><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>;
    case 'external-link':
      return <svg {...props}><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>;
    case 'map':
      return <svg {...props}><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>;
    case 'download':
      return <svg {...props}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
    default: {
      const _exhaustive: never = type;
      return _exhaustive;
    }
  }
}

/**
 * Parse linkApiWebservice which may have multi-service format "Name|URL; Name2|URL2".
 * Returns up to 2 action buttons from this field.
 */
function parseApiWebserviceLinks(raw: string, defaultLabel: string): ActionButton[] {
  const buttons: ActionButton[] = [];
  const services = raw.split(';').map(s => s.trim()).filter(Boolean);
  for (const service of services.slice(0, 2)) {
    if (service.includes('|')) {
      const pipeIndex = service.indexOf('|');
      const name = service.slice(0, pipeIndex).trim();
      const url = service.slice(pipeIndex + 1).trim();
      if (url) {
        buttons.push({ label: name || defaultLabel, href: url, style: 'bg-emerald-600 text-white border border-emerald-600', iconType: 'globe' });
      }
    } else if (service) {
      buttons.push({ label: defaultLabel, href: service, style: 'bg-emerald-600 text-white border border-emerald-600', iconType: 'globe' });
    }
  }
  return buttons;
}

/**
 * Build action buttons — only shown when the corresponding URL field is populated.
 * linkPrincipal ("Abrir recurso") always goes last if set.
 */
function buildActionButtons(entry: RichCatalogEntry, labels: {
  verNoMapa: string;
  descarregar: string;
  metadados: string;
  apiService: string;
  documentacao: string;
  abrirRecurso: string;
}): ActionButton[] {
  const buttons: ActionButton[] = [];

  if (entry.linkMapa) {
    buttons.push({ label: labels.verNoMapa, href: entry.linkMapa, style: 'bg-blue-600 text-white border border-blue-600', iconType: 'map' });
  }
  if (entry.linkDownload) {
    buttons.push({ label: labels.descarregar, href: entry.linkDownload, style: 'bg-gray-50 text-gray-800 border border-gray-400', iconType: 'download' });
  }
  if (entry.linkMetadados) {
    buttons.push({ label: labels.metadados, href: entry.linkMetadados, style: 'bg-gray-50 text-gray-800 border border-gray-400', iconType: 'file' });
  }
  if (entry.linkApiWebservice) {
    buttons.push(...parseApiWebserviceLinks(entry.linkApiWebservice, labels.apiService));
  }
  if (entry.linkDocumentacao) {
    buttons.push({ label: labels.documentacao, href: entry.linkDocumentacao, style: 'bg-gray-50 text-gray-800 border border-gray-400', iconType: 'book' });
  }
  if (entry.linkPrincipal) {
    buttons.push({ label: labels.abrirRecurso, href: entry.linkPrincipal, style: 'bg-emerald-600 text-white border border-emerald-600', iconType: 'external-link' });
  }

  return buttons.slice(0, 4);
}

export const CatalogResultCard: React.FC<CatalogResultCardProps> = ({ entry, compact = false }) => {
  const t = useTranslations('direction');
  const thumbnail = getCatalogThumbnail(entry);
  const thumbnailSrc = entry.imagemUrl?.trim() ? entry.imagemUrl : thumbnail.src;
  const thumbnailAlt = entry.textoAlternativoImagem || entry.titulo;
  const badgeText = entry.badgeTexto || entry.tipoRecurso;

  const buttonLabels = {
    verNoMapa: t('card.verNoMapa'),
    descarregar: t('card.descarregar'),
    metadados: t('card.metadados'),
    apiService: t('card.apiService'),
    documentacao: t('card.documentacao'),
    abrirRecurso: t('card.abrirRecurso'),
  };

  const actionButtons = buildActionButtons(entry, buttonLabels);

  const metadataChips: string[] = [];
  if (entry.temaPrincipal) metadataChips.push(entry.temaPrincipal);
  if (entry.tipoRecurso) metadataChips.push(entry.tipoRecurso);
  if (entry.sistemaFonte?.length) metadataChips.push(...entry.sistemaFonte);
  if (entry.ambitoTerritorial) metadataChips.push(entry.ambitoTerritorial);
  if (entry.disponibilidadeAcesso && entry.disponibilidadeAcesso.length > 0) {
    metadataChips.push(...entry.disponibilidadeAcesso);
  }

  if (compact) {
    // ── Compact layout ── horizontal, smaller padding, no chips, no guidance
    return (
      <div className="flex items-start gap-3 p-3 bg-white border border-gray-200 rounded-xl">
        {/* Thumbnail */}
        <div className="relative shrink-0">
          <img
            src={thumbnailSrc}
            alt={thumbnailAlt}
            className="w-16 h-16 object-cover rounded-lg"
          />
          {badgeText && (
            <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-full leading-tight max-w-[64px] truncate">
              {badgeText}
            </span>
          )}
        </div>

        {/* Text content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-1 flex-wrap">
            <span className="text-sm font-semibold text-gray-900 leading-snug">{entry.titulo}</span>
            {entry.sigla && (
              <span className="text-xs text-gray-500">({entry.sigla})</span>
            )}
          </div>
          {entry.descricaoCurta && (
            <p className="text-xs text-gray-600 mt-0.5 line-clamp-2">{entry.descricaoCurta}</p>
          )}
        </div>
      </div>
    );
  }

  // ── Non-compact (full) layout ── horizontal, one per row
  return (
    <div className="flex flex-col bg-white border border-gray-200 rounded-xl overflow-hidden">
      {/* PoInT recommended banner */}
      <div className="flex items-center gap-1.5 px-4 pt-3 pb-0">
        <svg className="w-3.5 h-3.5 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
        <span className="text-xs font-semibold text-emerald-600">{t('card.recomendadoPeloPoInT')}</span>
      </div>

      {/* Horizontal content row */}
      <div className="flex gap-4 p-4">
        {/* Thumbnail */}
        <div className="relative shrink-0 w-[160px] h-[140px] rounded-lg overflow-hidden bg-gray-100">
          <img
            src={thumbnailSrc}
            alt={thumbnailAlt}
            className="w-full h-full object-cover"
          />
          {badgeText && (
            <span className="absolute top-1.5 right-1.5 bg-indigo-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full leading-tight">
              {badgeText}
            </span>
          )}
        </div>

        {/* Content */}
        <div className="flex flex-col flex-1 min-w-0 gap-2">
          {/* Title */}
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <h2 className="text-base font-bold text-gray-900 leading-snug">{entry.titulo}</h2>
            {entry.sigla && (
              <span className="text-sm text-gray-500">({entry.sigla})</span>
            )}
          </div>

          {/* Description */}
          {entry.descricaoCurta && (
            <p className="text-sm text-gray-700 line-clamp-2">{entry.descricaoCurta}</p>
          )}

          {/* Metadata chips */}
          {metadataChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {metadataChips.map((chip, i) => (
                <span key={i} className="bg-gray-200 text-gray-700 rounded-full px-2 py-0.5 text-xs">
                  {chip}
                </span>
              ))}
            </div>
          )}

          {/* Guidance text */}
          {entry.useEstRecursoPara && (
            <p className="text-xs text-gray-700">
              <span className="font-semibold text-gray-900">{t('card.useEstRecursoPara')}</span>{' '}
              {entry.useEstRecursoPara}
            </p>
          )}

          {/* Action buttons */}
          {actionButtons.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-auto pt-1">
              {actionButtons.map((btn, i) => (
                <a
                  key={i}
                  href={btn.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-80 ${btn.style}`}
                >
                  <ButtonIcon type={btn.iconType} />
                  {btn.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
