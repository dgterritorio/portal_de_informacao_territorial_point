import { RichCatalogEntry } from '@/lib/catalogApi';

export interface ThumbnailResult {
  src: string;    // either imagemUrl from entry OR a data: URI SVG string
  badge: string;  // badge text: badgeTexto || tipoRecurso || ''
  alt: string;    // textoAlternativoImagem || titulo || ''
}

type ThumbnailKind =
  | 'platform'
  | 'api'
  | 'indicators'
  | 'document'
  | 'landuse'
  | 'cadastre'
  | 'topo'
  | 'restrictions';

interface ThumbnailConfig {
  backgroundColor: string;
  icon: string;
}

const THUMBNAIL_CONFIGS: Record<ThumbnailKind, ThumbnailConfig> = {
  platform: {
    backgroundColor: '#4f46e5',
    icon: '<rect x="16" y="12" width="32" height="32" rx="2" fill="none" stroke="white" stroke-width="2"/><rect x="20" y="16" width="8" height="6" fill="white"/><rect x="32" y="16" width="8" height="6" fill="white"/><rect x="20" y="26" width="8" height="6" fill="white"/><rect x="32" y="26" width="8" height="6" fill="white"/>',
  },
  api: {
    backgroundColor: '#059669',
    icon: '<circle cx="20" cy="32" r="4" fill="white"/><circle cx="32" cy="20" r="4" fill="white"/><circle cx="44" cy="32" r="4" fill="white"/><line x1="22" y1="30" x2="30" y2="22" stroke="white" stroke-width="2"/><line x1="34" y1="22" x2="42" y2="30" stroke="white" stroke-width="2"/>',
  },
  indicators: {
    backgroundColor: '#d97706',
    icon: '<rect x="18" y="30" width="4" height="16" fill="white"/><rect x="28" y="22" width="4" height="24" fill="white"/><rect x="38" y="26" width="4" height="20" fill="white"/>',
  },
  document: {
    backgroundColor: '#6b7280',
    icon: '<rect x="18" y="12" width="20" height="32" rx="2" fill="none" stroke="white" stroke-width="2"/><line x1="22" y1="18" x2="34" y2="18" stroke="white" stroke-width="1.5"/><line x1="22" y1="24" x2="34" y2="24" stroke="white" stroke-width="1.5"/><line x1="22" y1="30" x2="34" y2="30" stroke="white" stroke-width="1.5"/>',
  },
  landuse: {
    backgroundColor: '#16a34a',
    icon: '<rect x="16" y="14" width="6" height="6" fill="white"/><rect x="26" y="14" width="6" height="6" fill="white"/><rect x="36" y="14" width="6" height="6" fill="white"/><rect x="16" y="24" width="6" height="6" fill="white"/><rect x="26" y="24" width="6" height="6" fill="white"/><rect x="36" y="24" width="6" height="6" fill="white"/><rect x="16" y="34" width="6" height="6" fill="white"/><rect x="26" y="34" width="6" height="6" fill="white"/><rect x="36" y="34" width="6" height="6" fill="white"/>',
  },
  cadastre: {
    backgroundColor: '#b45309',
    icon: '<rect x="14" y="12" width="28" height="28" rx="1" fill="none" stroke="white" stroke-width="2"/><rect x="18" y="16" width="20" height="20" rx="1" fill="none" stroke="white" stroke-width="1.5"/><rect x="22" y="20" width="12" height="12" rx="1" fill="none" stroke="white" stroke-width="1"/>',
  },
  topo: {
    backgroundColor: '#0369a1',
    icon: '<path d="M 16 32 Q 24 28 32 32 T 48 32" fill="none" stroke="white" stroke-width="2"/><path d="M 16 28 Q 24 24 32 28 T 48 28" fill="none" stroke="white" stroke-width="1.5"/><path d="M 16 24 Q 24 20 32 24 T 48 24" fill="none" stroke="white" stroke-width="1.5"/><path d="M 16 20 Q 24 16 32 20 T 48 20" fill="none" stroke="white" stroke-width="1"/>',
  },
  restrictions: {
    backgroundColor: '#dc2626',
    icon: '<circle cx="32" cy="32" r="10" fill="none" stroke="white" stroke-width="2"/><line x1="24" y1="24" x2="40" y2="40" stroke="white" stroke-width="2"/>',
  },
};

/**
 * Infer thumbnail kind from catalog entry metadata
 */
function inferThumbnailKind(entry: RichCatalogEntry): ThumbnailKind {
  const tipoRecurso = (entry.tipoRecurso || '').toLowerCase();
  const temaPrincipal = (entry.temaPrincipal || '').toLowerCase();
  const sigla = (entry.sigla || '').toLowerCase();

  // Platform
  if (
    tipoRecurso.includes('plataforma') ||
    tipoRecurso.includes('geoportal') ||
    tipoRecurso.includes('visualizador')
  ) {
    return 'platform';
  }

  // API
  if (
    tipoRecurso.includes('api') ||
    tipoRecurso.includes('serviço') ||
    tipoRecurso.includes('service')
  ) {
    return 'api';
  }

  // Indicators
  if (
    tipoRecurso.includes('indicador') ||
    tipoRecurso.includes('estatística')
  ) {
    return 'indicators';
  }

  // Document
  if (
    tipoRecurso.includes('documento') ||
    tipoRecurso.includes('relatório') ||
    tipoRecurso.includes('publicação') ||
    tipoRecurso.includes('ficha')
  ) {
    return 'document';
  }

  // Landuse
  if (
    temaPrincipal.includes('ordenamento') ||
    temaPrincipal.includes('território') ||
    temaPrincipal.includes('uso do solo')
  ) {
    return 'landuse';
  }

  // Cadastre
  if (
    temaPrincipal.includes('cadastro') ||
    sigla.includes('cadastro')
  ) {
    return 'cadastre';
  }

  // Topo (including checks for SNIG/SNIT)
  if (
    temaPrincipal.includes('cartografia') ||
    temaPrincipal.includes('topografia') ||
    sigla.includes('snig') ||
    sigla.includes('snit')
  ) {
    return 'topo';
  }

  // Restrictions
  if (
    temaPrincipal.includes('restrição') ||
    temaPrincipal.includes('servidão') ||
    temaPrincipal.includes('rup')
  ) {
    return 'restrictions';
  }

  // Default fallback
  return 'topo';
}

/**
 * Generate an inline SVG data URI for a thumbnail
 */
function generateSvgDataUri(kind: ThumbnailKind): string {
  const config = THUMBNAIL_CONFIGS[kind];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
    <rect width="64" height="64" fill="${config.backgroundColor}"/>
    ${config.icon}
  </svg>`;

  // Use browser-compatible base64 encoding (btoa with UTF-8 handling)
  const encoded = btoa(unescape(encodeURIComponent(svg)));
  return `data:image/svg+xml;base64,${encoded}`;
}

/**
 * Get catalog thumbnail metadata
 * Maps a RichCatalogEntry to a ThumbnailResult with src, badge, and alt text
 */
export function getCatalogThumbnail(entry: RichCatalogEntry): ThumbnailResult {
  // Determine src
  let src: string;
  if (entry.imagemUrl && entry.imagemUrl.trim()) {
    src = entry.imagemUrl;
  } else {
    const kind = inferThumbnailKind(entry);
    src = generateSvgDataUri(kind);
  }

  // Determine badge
  const badge = entry.badgeTexto || entry.tipoRecurso || '';

  // Determine alt
  const alt = entry.textoAlternativoImagem || entry.titulo || '';

  return { src, badge, alt };
}
