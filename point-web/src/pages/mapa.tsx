import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLogo } from '@/contexts/LogoContext';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
import { AgoraHeader } from '@/components/AgoraHeader';
import { FeedbackModal } from '@/components/FeedbackModal';
import { Footer } from '@/components/Footer';
import { Toast } from '@/components/Toast';
import { useToast } from '@/hooks/useToast';
import { getI18nProps } from '@/lib/i18n';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';
import { PointItem, searchPointItems } from '@/lib/pointCollectionApi';
import { MapSearchResults } from '@/components/MapSearchResults';
import { useAuth } from '@/contexts/AuthContext';

// ── Helpers ──────────────────────────────────────────────────────

/** Compute a "MINX MINY MAXX MAXY" extent string from a GeoJSON geometry */
function getExtentFromGeometry(geometry: any): string | null {
  if (!geometry || !geometry.coordinates) return null;
  try {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    const processCoords = (coords: any[]): void => {
      if (typeof coords[0] === 'number') {
        minX = Math.min(minX, coords[0]);
        minY = Math.min(minY, coords[1]);
        maxX = Math.max(maxX, coords[0]);
        maxY = Math.max(maxY, coords[1]);
      } else {
        (coords as any[][]).forEach(processCoords);
      }
    };

    processCoords(geometry.coordinates);
    if (!isFinite(minX)) return null;

    if (minX === maxX && minY === maxY) {
      const buffer = 0.05;
      minX -= buffer; maxX += buffer;
      minY -= buffer; maxY += buffer;
    }

    return `${minX} ${minY} ${maxX} ${maxY}`;
  } catch {
    return null;
  }
}

function isWmsLink(href: string): boolean {
  const lowerHref = href.toLowerCase();
  if (lowerHref.includes('service=wms')) return true;
  if (lowerHref.includes('wms') && lowerHref.includes('getcapabilities')) return true;
  try {
    return new URL(href).pathname.toLowerCase().includes('wms');
  } catch { return false; }
}

function isWfsLink(href: string): boolean {
  const lower = href.toLowerCase();
  if (lower.includes('service=wfs')) return true;
  if (lower.includes('wfs') && lower.includes('getcapabilities')) return true;
  try { return new URL(href).pathname.toLowerCase().includes('wfs'); }
  catch { return false; }
}

function isCswLink(href: string): boolean {
  const lowerHref = href.toLowerCase();
  return (lowerHref.includes('csw') && lowerHref.includes('getrecordbyid')) ||
         (lowerHref.includes('service=csw') && lowerHref.includes('request=getrecordbyid')) ||
         (lowerHref.includes('service=csw') && lowerHref.includes('id='));
}

function cleanCswUrl(url: string): string {
  try {
    let cleanedUrl = url.replace(/([?&]service=CSW)\?/gi, '$1&');
    cleanedUrl = cleanedUrl.replace(/([?&]service=[^&]+)\?/gi, '$1&');

    const urlObj = new URL(cleanedUrl);
    const params = new URLSearchParams();
    const seenParams = new Set<string>();

    urlObj.searchParams.forEach((value, key) => {
      const lowerKey = key.toLowerCase();
      if (!seenParams.has(lowerKey)) {
        params.append(key, value);
        seenParams.add(lowerKey);
      }
    });

    const service = params.get('service');
    const id = params.get('id');
    const request = params.get('request');

    if (service?.toLowerCase() === 'csw' && id && request?.toLowerCase() !== 'getrecordbyid') {
      params.set('request', 'GetRecordById');
    }

    if (service?.toLowerCase() === 'csw' && request?.toLowerCase() === 'getrecordbyid') {
      if (!params.has('elementSetName')) {
        params.set('elementSetName', 'full');
      }
    }

    return `${urlObj.origin}${urlObj.pathname}?${params.toString()}`;
  } catch {
    return url;
  }
}

function getLinkTypeLabelKey(href: string): string {
  const url = href.toLowerCase();
  if (url.includes('wms') && url.includes('getcapabilities')) return 'linkTypeWmsService';
  if (url.includes('wfs') && url.includes('getcapabilities')) return 'linkTypeWfsService';
  if (url.includes('csw') && url.includes('getrecordbyid')) return 'linkTypeMetadataCsw';
  if (url.includes('csw') && url.includes('getcapabilities')) return 'linkTypeCatalogCsw';
  if (url.includes('geoportal') || url.includes('dados_abertos')) return 'linkTypeGeoportal';
  if (url.includes('.pdf')) return 'linkTypePdf';
  if (url.includes('.xml')) return 'linkTypeXml';
  if (url.includes('.json')) return 'linkTypeJson';
  return 'linkTypeExternal';
}

function getLanguageDisplay(languageCode: string): string {
  const code = languageCode.toLowerCase().trim();
  const langMap: { [key: string]: string } = {
    'por': 'PT', 'pt': 'PT', 'eng': 'EN', 'en': 'EN',
    'spa': 'ES', 'es': 'ES', 'fra': 'FR', 'fr': 'FR',
    'deu': 'DE', 'de': 'DE', 'ita': 'IT', 'it': 'IT',
  };
  return langMap[code] || code.toUpperCase();
}

function parseCswMetadata(xmlDoc: Document): any {
  const metadata: any = {
    title: '', abstract: '', keywords: [], contacts: [], identifiers: [],
    dates: {}, extent: null, links: [], format: '', language: '', type: '', rights: [],
  };

  try {
    const getTextContent = (selectors: string[]): string => {
      for (const selector of selectors) {
        const el = xmlDoc.querySelector(selector);
        if (el && el.textContent?.trim()) return el.textContent.trim();
      }
      return '';
    };

    const getAllTextContents = (selectors: string[]): string[] => {
      const results: string[] = [];
      for (const selector of selectors) {
        const els = xmlDoc.querySelectorAll(selector);
        els.forEach(el => {
          const text = el.textContent?.trim();
          if (text) results.push(text);
        });
      }
      return results;
    };

    metadata.title = getTextContent([
      'dc\\:title', 'title', 'MD_DataIdentification citation title CharacterString',
      'identificationInfo MD_DataIdentification citation CI_Citation title CharacterString',
      'identificationInfo > * citation > * title > *',
      'MD_Metadata identificationInfo > * citation > * title > *',
      'gmd\\:title gco\\:CharacterString',
      'gmd\\:identificationInfo gmd\\:MD_DataIdentification gmd\\:citation gmd\\:CI_Citation gmd\\:title gco\\:CharacterString',
    ]);

    metadata.abstract = getTextContent([
      'dct\\:abstract', 'dc\\:abstract', 'abstract', 'description',
      'dc\\:description', 'dct\\:description',
      'MD_DataIdentification abstract CharacterString',
      'identificationInfo MD_DataIdentification abstract CharacterString',
      'identificationInfo > * abstract > *',
      'MD_Metadata identificationInfo > * abstract > *',
      'gmd\\:abstract gco\\:CharacterString',
      'gmd\\:identificationInfo gmd\\:MD_DataIdentification gmd\\:abstract gco\\:CharacterString',
    ]);

    metadata.keywords = getAllTextContents([
      'dc\\:subject', 'subject', 'keyword',
      'MD_DataIdentification keyword CharacterString',
      'identificationInfo MD_DataIdentification keyword CharacterString',
      'descriptiveKeywords MD_Keywords keyword CharacterString',
      'gmd\\:keyword gco\\:CharacterString',
    ]);
    if (!Array.isArray(metadata.keywords)) metadata.keywords = [];

    metadata.type = getTextContent([
      'dc\\:type', 'type', 'hierarchyLevel MD_ScopeCode',
      'MD_Metadata hierarchyLevel MD_ScopeCode',
      'gmd\\:hierarchyLevel gmd\\:MD_ScopeCode',
    ]);
    if (!metadata.type) {
      const typeEl = xmlDoc.querySelector('hierarchyLevel MD_ScopeCode, MD_Metadata hierarchyLevel MD_ScopeCode, gmd\\:hierarchyLevel gmd\\:MD_ScopeCode');
      if (typeEl) metadata.type = typeEl.getAttribute('codeListValue') || '';
    }

    const dcIdentifier = getTextContent(['dc\\:identifier', 'identifier', 'gmd\\:identifier']);
    if (dcIdentifier) metadata.identifiers.push({ type: 'Identifier', value: dcIdentifier });

    const fileId = getTextContent([
      'fileIdentifier CharacterString', 'MD_Metadata fileIdentifier CharacterString',
      'fileIdentifier > *', 'gmd\\:fileIdentifier gco\\:CharacterString',
    ]);
    if (fileId && !metadata.identifiers.some((i: any) => i.value === fileId)) {
      metadata.identifiers.push({ type: 'File Identifier', value: fileId });
    }

    const dateEls = xmlDoc.querySelectorAll('date, CI_Date, gmd\\:date, gmd\\:CI_Date');
    dateEls.forEach(dateEl => {
      const dateValue = dateEl.querySelector('Date, DateTime, CharacterString, gco\\:Date, gco\\:DateTime')?.textContent?.trim();
      const dateTypeEl = dateEl.querySelector('CI_DateTypeCode, dateType, gmd\\:CI_DateTypeCode');
      const dateType = dateTypeEl?.getAttribute('codeListValue') || dateTypeEl?.textContent?.trim() || 'date';
      if (dateValue) metadata.dates[dateType] = dateValue;
    });

    const contactEls = xmlDoc.querySelectorAll('contact, CI_ResponsibleParty, gmd\\:contact, gmd\\:CI_ResponsibleParty, pointOfContact');
    contactEls.forEach(contactEl => {
      const orgName = contactEl.querySelector('organisationName CharacterString, organisationName > *, gmd\\:organisationName gco\\:CharacterString')?.textContent?.trim();
      const roleEl = contactEl.querySelector('role CI_RoleCode, role > *, gmd\\:role gmd\\:CI_RoleCode');
      const role = roleEl?.getAttribute('codeListValue') || roleEl?.textContent?.trim();
      const email = contactEl.querySelector('electronicMailAddress CharacterString, electronicMailAddress > *, gmd\\:electronicMailAddress gco\\:CharacterString')?.textContent?.trim();
      if (orgName || email) {
        metadata.contacts.push({ organization: orgName || '', role: role || '', email: email || '' });
      }
    });

    const bboxSelectors = [
      'EX_GeographicBoundingBox', 'geographicElement EX_GeographicBoundingBox',
      'extent EX_Extent geographicElement EX_GeographicBoundingBox',
      'gmd\\:EX_GeographicBoundingBox',
      'gmd\\:extent gmd\\:EX_Extent gmd\\:geographicElement gmd\\:EX_GeographicBoundingBox',
    ];
    for (const selector of bboxSelectors) {
      const bboxEl = xmlDoc.querySelector(selector);
      if (bboxEl) {
        const westLon = bboxEl.querySelector('westBoundLongitude Decimal, westBoundLongitude > *, gmd\\:westBoundLongitude gco\\:Decimal')?.textContent?.trim();
        const eastLon = bboxEl.querySelector('eastBoundLongitude Decimal, eastBoundLongitude > *, gmd\\:eastBoundLongitude gco\\:Decimal')?.textContent?.trim();
        const southLat = bboxEl.querySelector('southBoundLatitude Decimal, southBoundLatitude > *, gmd\\:southBoundLatitude gco\\:Decimal')?.textContent?.trim();
        const northLat = bboxEl.querySelector('northBoundLatitude Decimal, northBoundLatitude > *, gmd\\:northBoundLatitude gco\\:Decimal')?.textContent?.trim();
        if (westLon && eastLon && southLat && northLat) {
          metadata.extent = { west: parseFloat(westLon), east: parseFloat(eastLon), south: parseFloat(southLat), north: parseFloat(northLat) };
          break;
        }
      }
    }

    const linkEls = xmlDoc.querySelectorAll('onLine, CI_OnlineResource, gmd\\:onLine, gmd\\:CI_OnlineResource, transferOptions, distributionInfo');
    linkEls.forEach(linkEl => {
      const linkage = linkEl.querySelector('linkage URL, linkage > *, gmd\\:linkage gmd\\:URL')?.textContent?.trim();
      const name = linkEl.querySelector('name CharacterString, name > *, gmd\\:name gco\\:CharacterString')?.textContent?.trim();
      const description = linkEl.querySelector('description CharacterString, description > *, gmd\\:description gco\\:CharacterString')?.textContent?.trim();
      const protocol = linkEl.querySelector('protocol CharacterString, protocol > *, gmd\\:protocol gco\\:CharacterString')?.textContent?.trim();
      if (linkage) metadata.links.push({ href: linkage, title: name || description || '', protocol });
    });

    const dcUriEls = xmlDoc.querySelectorAll('dc\\:URI, URI');
    dcUriEls.forEach(uriEl => {
      const uriValue = uriEl.textContent?.trim();
      if (uriValue) {
        const lowerUri = uriValue.toLowerCase();
        let protocol = '', title = '';
        if (lowerUri.includes('wms') && lowerUri.includes('getcapabilities')) { protocol = 'OGC:WMS'; title = 'WMS Service'; }
        else if (lowerUri.includes('wfs') && lowerUri.includes('getcapabilities')) { protocol = 'OGC:WFS'; title = 'WFS Service'; }
        else if (lowerUri.includes('wms')) { protocol = 'OGC:WMS'; title = 'WMS Service'; }
        else if (lowerUri.includes('wfs')) { protocol = 'OGC:WFS'; title = 'WFS Service'; }
        if (!metadata.links.some((l: any) => l.href === uriValue)) {
          metadata.links.push({ href: uriValue, title: title || 'Online Resource', protocol });
        }
      }
    });

    metadata.format = getTextContent([
      'dc\\:format', 'format', 'distributionFormat MD_Format name CharacterString',
      'gmd\\:distributionFormat gmd\\:MD_Format gmd\\:name gco\\:CharacterString',
    ]);

    metadata.language = getTextContent([
      'language CharacterString', 'language > *', 'MD_Metadata language CharacterString',
      'gmd\\:language gco\\:CharacterString', 'gmd\\:language gmd\\:LanguageCode',
    ]);
    if (!metadata.language) {
      const langEl = xmlDoc.querySelector('language LanguageCode, gmd\\:language gmd\\:LanguageCode');
      if (langEl) metadata.language = langEl.getAttribute('codeListValue') || '';
    }

    metadata.rights = getAllTextContents([
      'dc\\:rights', 'dct\\:rights', 'rights',
      'resourceConstraints MD_LegalConstraints useLimitation CharacterString',
      'gmd\\:resourceConstraints gmd\\:MD_LegalConstraints gmd\\:useLimitation gco\\:CharacterString',
      'gmd\\:resourceConstraints gmd\\:MD_Constraints gmd\\:useLimitation gco\\:CharacterString',
    ]);
    if (!Array.isArray(metadata.rights)) metadata.rights = [];
  } catch { /* graceful degradation */ }

  return metadata;
}

function parseWmsUrl(url: string) {
  try {
    const urlObj = new URL(url);
    const baseUrl = `${urlObj.origin}${urlObj.pathname}`;
    const params = new URLSearchParams(urlObj.search);
    return {
      baseUrl,
      service: params.get('service') || 'WMS',
      version: params.get('version') || '1.3.0',
      request: params.get('request') || 'GetCapabilities',
    };
  } catch { return null; }
}

function parseWmsCapabilities(xmlDoc: Document): any[] {
  const layers: any[] = [];
  const layerElements = Array.from(xmlDoc.getElementsByTagName('Layer'));

  layerElements.forEach((layerElement) => {
    const nameElement = layerElement.getElementsByTagName('Name')[0];
    if (!nameElement) return;

    const name = nameElement.textContent || '';
    const titleElement = layerElement.getElementsByTagName('Title')[0];
    const title = titleElement?.textContent || name;
    const abstractElement = layerElement.getElementsByTagName('Abstract')[0];
    const abstract = abstractElement?.textContent;

    let boundingBox;
    const bboxElements = layerElement.getElementsByTagName('BoundingBox');
    if (bboxElements.length > 0) {
      const bbox = bboxElements[0];
      boundingBox = {
        minx: parseFloat(bbox.getAttribute('minx') || '0'),
        miny: parseFloat(bbox.getAttribute('miny') || '0'),
        maxx: parseFloat(bbox.getAttribute('maxx') || '0'),
        maxy: parseFloat(bbox.getAttribute('maxy') || '0'),
        crs: bbox.getAttribute('CRS') || bbox.getAttribute('SRS') || 'EPSG:4326',
      };
    }

    const crsElements = Array.from(layerElement.getElementsByTagName('CRS'));
    const srsElements = Array.from(layerElement.getElementsByTagName('SRS'));
    const crs = [...crsElements, ...srsElements].map(el => el.textContent).filter(Boolean) as string[];

    const queryable = layerElement.getAttribute('queryable') === '1';

    const styleElements = Array.from(layerElement.getElementsByTagName('Style'));
    const styles = styleElements.map(styleEl => {
      const styleNameEl = styleEl.getElementsByTagName('Name')[0];
      const styleTitleEl = styleEl.getElementsByTagName('Title')[0];
      return { name: styleNameEl?.textContent || '', title: styleTitleEl?.textContent || styleNameEl?.textContent || 'Default' };
    });

    layers.push({ name, title, abstract, boundingBox, crs, queryable, styles });
  });

  return layers;
}

// ── Memoized Map Iframe ──────────────────────────────────────────
const MapIframe = React.memo(function MapIframe({ src }: { src: string }) {
  return (
    <iframe
      src={src}
      className="absolute inset-0 w-full h-full border-0"
      title="VMapasPT"
      allowFullScreen
    />
  );
});

// ── Main Page ────────────────────────────────────────────────────
export default function MapaPage() {
  const router = useRouter();
  const tMap = useTranslations('map');
  const tSearch = useTranslations('search');
  const { isAuthenticated } = useAuth();
  const { setLogoSrc } = useLogo();
  useEffect(() => {
    setLogoSrc('/images/logos/MapasPT%20Ativo%2011@300x.png');
    return () => setLogoSrc(null);
  }, [setLogoSrc]);

  // WMS state
  const [wmsUrl, setWmsUrl] = useState<string | null>(null);
  const [wmsLayers, setWmsLayers] = useState<any[]>([]);
  const [selectedWmsLayer, setSelectedWmsLayer] = useState<any | null>(null);
  const [selectedWmsStyle, setSelectedWmsStyle] = useState<string>('');
  const [isWmsLoading, setIsWmsLoading] = useState(false);
  const [wmsError, setWmsError] = useState(false);

  // Location state (from MapLocateSearch or bookmarks)
  const [searchOndeExtent, setSearchOndeExtent] = useState<string | null>(null);

  // CSW Metadata Modal state
  const [cswModalOpen, setCswModalOpen] = useState(false);
  const [cswMetadata, setCswMetadata] = useState<any>(null);
  const [cswLoading, setCswLoading] = useState(false);

  // Feedback modal
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);

  // Per-session caches
  const wmsCacheRef = useRef<Map<string, any[]>>(new Map());
  const cswCacheRef = useRef<Map<string, any>>(new Map());
  const wmsAbortRef = useRef<AbortController | null>(null);
  const cswAbortRef = useRef<AbortController | null>(null);

  // Bookmark save state
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [bookmarkName, setBookmarkName] = useState('');
  const { toast, showToast, hideToast } = useToast();
  const pendingWmsLayerRef = useRef<string | null>(null);

  // Config ready
  const [configReady, setConfigReady] = useState(false);

  useEffect(() => {
    loadRuntimeConfig().then(() => setConfigReady(true)).catch(() => {});
  }, []);

  const [pointQuery, setPointQuery] = useState('');
  const [pointResults, setPointResults] = useState<PointItem[]>([]);
  const [pointSearchLoading, setPointSearchLoading] = useState(false);
  const pointSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (pointSearchTimerRef.current) clearTimeout(pointSearchTimerRef.current);
    if (pointQuery.trim().length < 2) {
      setPointResults([]);
      return;
    }
    let cancelled = false;
    pointSearchTimerRef.current = setTimeout(async () => {
      setPointSearchLoading(true);
      try {
        const config = await loadRuntimeConfig();
        const results = await searchPointItems(config.apiBaseUrl, pointQuery);
        if (!cancelled) setPointResults(results);
      } finally {
        if (!cancelled) setPointSearchLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      if (pointSearchTimerRef.current) clearTimeout(pointSearchTimerRef.current);
    };
  }, [pointQuery]);

  // ── WMS Capabilities ───────────────────────────────────────────
  const loadWmsCapabilities = useCallback(async (url: string) => {
    const parsedUrl = parseWmsUrl(url);
    if (!parsedUrl) return;

    const capabilitiesUrl = `${parsedUrl.baseUrl}?service=WMS&request=GetCapabilities&version=${parsedUrl.version}`;

    if (wmsCacheRef.current.has(capabilitiesUrl)) {
      const cachedLayers = wmsCacheRef.current.get(capabilitiesUrl)!;
      setWmsLayers(cachedLayers);
      if (cachedLayers.length > 0) {
        if (pendingWmsLayerRef.current) {
          const pending = cachedLayers.find((l: any) => l.name === pendingWmsLayerRef.current);
          const layerToSelect = pending ?? cachedLayers[0];
          setSelectedWmsLayer(layerToSelect);
          setSelectedWmsStyle(layerToSelect.styles[0]?.name ?? '');
          pendingWmsLayerRef.current = null;
        } else {
          const firstLayer = cachedLayers[0];
          setSelectedWmsLayer(firstLayer);
          setSelectedWmsStyle(firstLayer.styles[0]?.name ?? '');
        }
      }
      return;
    }

    wmsAbortRef.current?.abort();
    const controller = new AbortController();
    wmsAbortRef.current = controller;

    try {
      setIsWmsLoading(true);
      setWmsError(false);
      const config = await loadRuntimeConfig();
      const proxyUrl = `${config.apiBaseUrl}/api/ogc/proxy?url=${encodeURIComponent(capabilitiesUrl)}`;
      const response = await fetch(proxyUrl, { signal: controller.signal });

      if (response.ok) {
        const xmlText = await response.text();
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
        const parsedLayers = parseWmsCapabilities(xmlDoc);

        wmsCacheRef.current.set(capabilitiesUrl, parsedLayers);
        setWmsLayers(parsedLayers);

        if (parsedLayers.length > 0) {
          if (pendingWmsLayerRef.current) {
            const pending = parsedLayers.find((l: any) => l.name === pendingWmsLayerRef.current);
            const layerToSelect = pending ?? parsedLayers[0];
            setSelectedWmsLayer(layerToSelect);
            setSelectedWmsStyle(layerToSelect.styles[0]?.name ?? '');
            pendingWmsLayerRef.current = null;
          } else {
            const firstLayer = parsedLayers[0];
            setSelectedWmsLayer(firstLayer);
            setSelectedWmsStyle(firstLayer.styles[0]?.name ?? '');
          }
        } else {
          setWmsError(true);
        }
      } else {
        setWmsError(true);
      }
    } catch (err) {
      if ((err as any)?.name === 'AbortError') return;
      setWmsError(true);
    } finally {
      setIsWmsLoading(false);
    }
  }, []);

  const handleRetryWms = useCallback(() => {
    if (!wmsUrl) return;
    const parsed = parseWmsUrl(wmsUrl);
    if (parsed) {
      const capabilitiesUrl = `${parsed.baseUrl}?service=WMS&request=GetCapabilities&version=${parsed.version}`;
      wmsCacheRef.current.delete(capabilitiesUrl);
    }
    setWmsLayers([]);
    setWmsError(false);
    loadWmsCapabilities(wmsUrl);
  }, [wmsUrl, loadWmsCapabilities]);

  const handleSelectPointItem = useCallback((item: PointItem) => {
    if (item.bbox) {
      const [west, south, east, north] = item.bbox;
      setSearchOndeExtent(`${west} ${south} ${east} ${north}`);
    }
    if (item.wmsUrl) {
      setWmsUrl(item.wmsUrl);
      // NOTE: loadWmsCapabilities is called explicitly below.
      // Do not add a useEffect([wmsUrl]) — it would cause a double-fetch.
      loadWmsCapabilities(item.wmsUrl);
    }
    setPointQuery('');
    setPointResults([]);
  }, [loadWmsCapabilities]);

  // ── CSW Metadata ───────────────────────────────────────────────
  const loadCswMetadata = useCallback(async (url: string) => {
    const cleanedUrl = cleanCswUrl(url);

    if (cswCacheRef.current.has(cleanedUrl)) {
      setCswMetadata(cswCacheRef.current.get(cleanedUrl));
      setCswModalOpen(true);
      return;
    }

    cswAbortRef.current?.abort();
    const controller = new AbortController();
    cswAbortRef.current = controller;

    setCswLoading(true);
    setCswMetadata(null);

    try {
      const config = await loadRuntimeConfig();
      const proxyUrl = `${config.apiBaseUrl}/api/ogc/proxy?url=${encodeURIComponent(cleanedUrl)}`;
      const response = await fetch(proxyUrl, { signal: controller.signal });

      if (response.ok) {
        const xmlText = await response.text();
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
        const parserError = xmlDoc.querySelector('parsererror');
        if (parserError) {
          setCswMetadata({ error: 'Failed to parse XML response' });
          setCswModalOpen(true);
          return;
        }
        const metadata = parseCswMetadata(xmlDoc);
        cswCacheRef.current.set(cleanedUrl, metadata);
        setCswMetadata(metadata);
        setCswModalOpen(true);
      } else {
        setCswMetadata({ error: `Failed to fetch metadata: ${response.statusText}` });
        setCswModalOpen(true);
      }
    } catch (error) {
      if ((error as any)?.name === 'AbortError') return;
      setCswMetadata({ error: `Error: ${error}` });
      setCswModalOpen(true);
    } finally {
      setCswLoading(false);
    }
  }, []);

  // ── Bookmark restoration from URL params ───────────────────────
  useEffect(() => {
    if (!router.isReady || !configReady) return;
    const { bExtent, bWmsUrl, bWmsLayer, bWmsStyle } = router.query;
    if (bExtent && typeof bExtent === 'string') setSearchOndeExtent(bExtent);
    if (bWmsUrl && typeof bWmsUrl === 'string') {
      setWmsUrl(bWmsUrl);
      if (bWmsLayer && typeof bWmsLayer === 'string') {
        pendingWmsLayerRef.current = bWmsLayer;
      }
      if (bWmsStyle && typeof bWmsStyle === 'string') setSelectedWmsStyle(bWmsStyle);
      loadWmsCapabilities(bWmsUrl);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only restore bookmarks once when router is ready
  }, [router.isReady, configReady, loadWmsCapabilities]);

  // ── MapasPT URL builders ───────────────────────────────────────
  const buildMapasPTParams = useCallback((lang: string): URLSearchParams => {
    const params = new URLSearchParams();

    if (wmsUrl && selectedWmsLayer) {
      const parsedWms = parseWmsUrl(wmsUrl);
      if (parsedWms) {
        params.set('type', 'wms');
        params.set('url', parsedWms.baseUrl);
        params.set('layers', selectedWmsLayer.name);
        if (selectedWmsLayer.title) params.set('title', selectedWmsLayer.title);
        if (selectedWmsStyle) params.set('styles', selectedWmsStyle);

        if (searchOndeExtent) {
          params.set('extent', searchOndeExtent);
        } else if (selectedWmsLayer.boundingBox) {
          const { minx, miny, maxx, maxy } = selectedWmsLayer.boundingBox;
          params.set('extent', `${minx} ${miny} ${maxx} ${maxy}`);
          if (selectedWmsLayer.boundingBox.crs) params.set('crs', selectedWmsLayer.boundingBox.crs);
        }
      }
    } else if (searchOndeExtent) {
      params.set('extent', searchOndeExtent);
    }

    params.set('lang', lang);
    return params;
  }, [wmsUrl, selectedWmsLayer, selectedWmsStyle, searchOndeExtent]);

  const handleOpenInMapasPT = useCallback(() => {
    const lang = router.locale === 'en' ? 'en' : 'pt';
    const params = buildMapasPTParams(lang);
    window.open(`https://mapaspt.dgterritorio.gov.pt/sso/init?redirect=/mapa/mapaspt&${params.toString()}`, '_blank', 'noopener,noreferrer');
  }, [buildMapasPTParams, router.locale]);

  // ── MapasPT Embed URL with debounce ────────────────────────────
  const mapasPTEmbedUrl = React.useMemo(() => {
    const lang = router.locale === 'en' ? 'en' : 'pt';
    const params = buildMapasPTParams(lang);
    return `https://mapaspt.dgterritorio.gov.pt/embedded/mapa/mini?${params.toString()}`;
  }, [buildMapasPTParams, router.locale]);

  const mapUrlDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [committedMapasPTUrl, setCommittedMapasPTUrl] = useState(mapasPTEmbedUrl);

  useEffect(() => {
    if (mapUrlDebounceRef.current) clearTimeout(mapUrlDebounceRef.current);
    mapUrlDebounceRef.current = setTimeout(() => {
      setCommittedMapasPTUrl(mapasPTEmbedUrl);
    }, 600);
    return () => {
      if (mapUrlDebounceRef.current) clearTimeout(mapUrlDebounceRef.current);
    };
  }, [mapasPTEmbedUrl]);

  // ── Bookmark save ──────────────────────────────────────────────
  const handleSaveBookmark = useCallback(() => {
    const name = bookmarkName.trim() || selectedWmsLayer?.title || 'Vista do Mapa';
    const extent = searchOndeExtent ?? (selectedWmsLayer?.boundingBox
      ? `${selectedWmsLayer.boundingBox.minx} ${selectedWmsLayer.boundingBox.miny} ${selectedWmsLayer.boundingBox.maxx} ${selectedWmsLayer.boundingBox.maxy}`
      : null);
    const bookmark = {
      id: Date.now().toString(),
      name,
      extent,
      wmsUrl: wmsUrl ?? null,
      wmsLayerName: selectedWmsLayer?.name ?? null,
      wmsLayerTitle: selectedWmsLayer?.title ?? null,
      wmsStyle: selectedWmsStyle || null,
      createdAt: new Date().toISOString(),
    };
    try {
      const stored = localStorage.getItem('point_map_bookmarks');
      const existing: any[] = stored ? JSON.parse(stored) : [];
      localStorage.setItem('point_map_bookmarks', JSON.stringify([...existing, bookmark]));
      showToast(tMap('viewSaved'), 'success');
      setShowSaveDialog(false);
      setBookmarkName('');
    } catch { /* ignore storage errors */ }
  }, [bookmarkName, selectedWmsLayer, searchOndeExtent, wmsUrl, selectedWmsStyle, showToast, tMap]);

  return (
    <>
      <Head>
        <title>{tMap('pageTitle')}</title>
        <meta name="description" content={tMap('pageDescription')} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="flex flex-col min-h-screen bg-white">
        <main id="main-content" className="flex-grow">
          <AgoraHeader />

          {/* ── Hero Section ──────────────────────────────────────── */}
          <div data-hero-section className="-mt-[100px] relative bg-gray-900 text-white pt-[100px] pb-10">
            <img
              src="/images/bg/lisboa.webp"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
            <div className="absolute inset-0 bg-black/15 backdrop-blur-sm pointer-events-none" />
            {/* Top gradient — darkens the navbar overlap area and fades to transparent */}
            <div className="absolute top-0 left-0 right-0 h-[220px] bg-gradient-to-b from-black/70 to-transparent pointer-events-none z-[1]" />

            {/* Hero Text — centered */}
            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col items-center text-center gap-6">
                <h1 className="text-xl md:text-3xl text-white max-w-3xl mx-auto drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                  {tMap('subtitle')}
                </h1>
                <div>
                  <p className="text-gray-200 text-base md:text-lg max-w-3xl leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                    {tMap('heroDescription')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
                  <a
                    href="https://mapaspt.dgterritorio.gov.pt/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block px-6 py-2.5 bg-white/20 hover:bg-white/30 text-white border border-white/30 rounded-full text-sm font-medium tracking-wide transition-all"
                  >
                    {tMap('exploreOnMapasPT')}
                  </a>
                  <a
                    href="https://www.dgterritorio.gov.pt/visualizadores"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-full text-sm font-medium tracking-wide transition-all"
                  >
                    {tMap('exploreAllViewers')}
                  </a>
                </div>
                {/* PoInt search bar */}
                <div className="relative z-20 w-full max-w-3xl mx-auto">
                  <div className="rounded-full bg-white/15 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.15)] p-1.5">
                    <div className="flex items-center bg-white rounded-full pl-5 pr-1.5 py-1.5 gap-2">
                      <div className="relative flex-1 min-w-0">
                        <label htmlFor="point-search-input" className="sr-only">{tMap('pointSearchLabel')}</label>
                        <input
                          id="point-search-input"
                          type="text"
                          value={pointQuery}
                          onChange={(e) => setPointQuery(e.target.value)}
                          placeholder={tMap('pointSearchPlaceholder')}
                          className="w-full pr-7 py-2 text-sm bg-transparent outline-none text-gray-700 placeholder-gray-400"
                        />
                        {pointQuery && !pointSearchLoading && (
                          <button
                            type="button"
                            onClick={() => { setPointQuery(''); setPointResults([]); }}
                            className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                            aria-label={tMap('clearSearch')}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                      </div>
                      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center text-white">
                        {pointSearchLoading ? (
                          <div
                            className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"
                            aria-label={tMap('pointSearchLoading')}
                          />
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                          </svg>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Results overlay — expands below the search card inside the hero */}
                  <MapSearchResults
                    results={pointResults}
                    onSelectItem={handleSelectPointItem}
                    hintText={tMap('pointSearchFullHint')}
                    hintActionText={tMap('pointSearchFullHintAction')}
                    hintTooltipText={tMap('pointSearchFullHintTooltip')}
                    viewInSnigLabel={tMap('pointSearchViewInSnig')}
                    onScrollToMap={() => {
                      document.querySelector('[data-map-section]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ── Map Section ───────────────────────────────────────── */}
          <div data-map-section className="relative w-full overflow-hidden" style={{ height: 'calc(100vh - 280px)' }}>
              <MapIframe src={committedMapasPTUrl} />

              {/* Open in full MapasPT viewer */}
              <div className="absolute right-6 z-[1000]" style={{ bottom: '6rem' }}>
                <button
                  onClick={handleOpenInMapasPT}
                  className="flex items-center gap-2 px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-all shadow-lg hover:shadow-xl font-medium text-sm group"
                  title={tMap('openInMapasPT')}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  <span>{tMap('openInMapasPT')}</span>
                  <svg className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </button>
              </div>

              {/* Save map view — authenticated users with active view */}
              {/*{isAuthenticated && (wmsUrl || searchOndeExtent) && (*/}
              {/*  <div className="absolute top-3 right-3 z-10">*/}
              {/*    {showSaveDialog ? (*/}
              {/*      <div className="bg-white rounded-lg shadow-xl border border-primary-100 p-4 w-64">*/}
              {/*        <p className="text-xs font-semibold text-primary-600 uppercase tracking-wider mb-2">{tMap('saveView')}</p>*/}
              {/*        <input*/}
              {/*          type="text"*/}
              {/*          value={bookmarkName}*/}
              {/*          onChange={e => setBookmarkName(e.target.value)}*/}
              {/*          onKeyDown={e => {*/}
              {/*            if (e.key === 'Enter') handleSaveBookmark();*/}
              {/*            if (e.key === 'Escape') setShowSaveDialog(false);*/}
              {/*          }}*/}
              {/*          placeholder={tMap('viewNamePlaceholder')}*/}
              {/*          autoFocus*/}
              {/*          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-accent-blue mb-2"*/}
              {/*        />*/}
              {/*        {selectedWmsLayer && (*/}
              {/*          <p className="text-xs text-gray-700 mb-2 truncate">📡 {selectedWmsLayer.title}</p>*/}
              {/*        )}*/}
              {/*        <div className="flex gap-2">*/}
              {/*          <button*/}
              {/*            onClick={() => setShowSaveDialog(false)}*/}
              {/*            className="flex-1 px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg transition-colors"*/}
              {/*          >*/}
              {/*            Cancelar*/}
              {/*          </button>*/}
              {/*          <button*/}
              {/*            onClick={handleSaveBookmark}*/}
              {/*            className="flex-1 px-3 py-1.5 text-sm bg-accent-blue text-white rounded-lg hover:bg-primary-700 transition-all font-semibold"*/}
              {/*          >*/}
              {/*            Guardar*/}
              {/*          </button>*/}
              {/*        </div>*/}
              {/*      </div>*/}
              {/*    ) : (*/}
              {/*      <button*/}
              {/*        onClick={() => { setShowSaveDialog(true); setBookmarkName(selectedWmsLayer?.title ?? ''); }}*/}
              {/*        className="flex items-center gap-2 px-3 py-2 bg-white/90 backdrop-blur-sm text-primary-600 text-xs font-semibold rounded-lg shadow-md border border-primary-100 hover:bg-primary-50 transition-all"*/}
              {/*      >*/}
              {/*        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">*/}
              {/*          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />*/}
              {/*        </svg>*/}
              {/*        {tMap('saveView')}*/}
              {/*      </button>*/}
              {/*    )}*/}
              {/*  </div>*/}
              {/*)}*/}
            </div>

          {/* ── CSW Metadata Modal ────────────────────────────────── */}
          {cswModalOpen && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4">
              <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                <div className="bg-primary-600 text-white p-6 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <h2 className="text-xl font-semibold">{tMap('cswMetadata')}</h2>
                  </div>
                  <button onClick={() => setCswModalOpen(false)} className="text-white hover:bg-primary-700 rounded-lg p-2 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                  {cswLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
                        <p className="text-gray-600">{tMap('loadingMetadata')}</p>
                      </div>
                    </div>
                  ) : cswMetadata?.error ? (
                    <div className="text-center py-12">
                      <svg className="w-16 h-16 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-gray-900 font-semibold mb-2">{tMap('errorLoadingMetadata')}</p>
                      <p className="text-gray-600">{cswMetadata.error}</p>
                    </div>
                  ) : cswMetadata ? (
                    <div className="space-y-6">
                      {!cswMetadata.title && !cswMetadata.abstract && cswMetadata.identifiers?.length === 0 && (
                        <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200 mb-4">
                          <div className="flex items-start gap-3">
                            <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <div>
                              <p className="text-sm font-semibold text-yellow-800 mb-1">{tMap('limitedMetadata')}</p>
                              <p className="text-xs text-yellow-700">{tMap('limitedMetadataDesc')}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {cswMetadata.title && (
                        <div><h3 className="text-2xl font-bold text-gray-900 mb-2">{cswMetadata.title}</h3></div>
                      )}

                      {cswMetadata.abstract && (
                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                          <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">{tMap('abstract')}</h4>
                          <p className="text-sm text-gray-800 leading-relaxed">{cswMetadata.abstract}</p>
                        </div>
                      )}

                      {cswMetadata.identifiers && cswMetadata.identifiers.length > 0 && (
                        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                          <h4 className="text-sm font-semibold text-blue-900 uppercase tracking-wide mb-3">{tMap('identifiers')}</h4>
                          <div className="space-y-2">
                            {cswMetadata.identifiers.map((id: any, idx: number) => (
                              <div key={idx} className="flex items-start gap-2">
                                <span className="text-xs font-medium text-blue-700 bg-blue-100 px-2 py-1 rounded">{id.type}</span>
                                <span className="text-sm text-gray-800 font-mono break-all">{id.value}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {cswMetadata.keywords && cswMetadata.keywords.length > 0 && (
                        <div className="bg-white rounded-lg p-4 border border-gray-200">
                          <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">{tMap('keywords')} ({Array.isArray(cswMetadata.keywords) ? cswMetadata.keywords.length : 0})</h4>
                          <div className="flex flex-wrap gap-2">
                            {(Array.isArray(cswMetadata.keywords) ? cswMetadata.keywords : []).map((keyword: string, idx: number) => (
                              <span key={idx} className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200 hover:bg-purple-200 transition-colors">
                                {keyword}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {cswMetadata.rights && cswMetadata.rights.length > 0 && (
                        <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                          <h4 className="text-sm font-semibold text-amber-900 uppercase tracking-wide mb-3">{tMap('rights')}</h4>
                          <div className="space-y-2">
                            {cswMetadata.rights.map((right: string, idx: number) => (
                              <div key={idx} className="flex items-start gap-2 p-2 bg-white rounded border border-amber-200">
                                <svg className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                                </svg>
                                <span className="text-xs text-gray-800">{right}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                        {cswMetadata.type && (
                          <div className="bg-white rounded-lg p-4 border border-gray-200">
                            <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1">{tMap('resourceType')}</h4>
                            <p className="text-sm text-gray-900 font-medium">{cswMetadata.type}</p>
                          </div>
                        )}
                        {cswMetadata.language && (
                          <div className="bg-white rounded-lg p-4 border border-gray-200">
                            <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1">{tMap('language')}</h4>
                            <p className="text-sm font-semibold text-gray-900">{getLanguageDisplay(cswMetadata.language)}</p>
                          </div>
                        )}
                        {cswMetadata.format && (
                          <div className="bg-white rounded-lg p-4 border border-gray-200">
                            <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1">{tMap('format')}</h4>
                            <p className="text-sm text-gray-900 font-medium">{cswMetadata.format}</p>
                          </div>
                        )}
                      </div>

                      {cswMetadata.dates && Object.keys(cswMetadata.dates).length > 0 && (
                        <div className="bg-white rounded-lg p-4 border border-gray-200">
                          <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">{tMap('dates')}</h4>
                          <div className="grid grid-cols-2 gap-3">
                            {Object.entries(cswMetadata.dates).map(([type, date]: [string, any]) => (
                              <div key={type} className="flex items-center gap-2">
                                <span className="text-xs text-gray-600 capitalize">{type}:</span>
                                <span className="text-sm text-gray-900">{date}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {cswMetadata.extent && (
                        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                          <h4 className="text-sm font-semibold text-green-900 uppercase tracking-wide mb-3">{tMap('geographicExtent')}</h4>
                          <div className="grid grid-cols-2 gap-2 text-sm font-mono">
                            <div><span className="text-green-700">{tMap('west')}:</span> <span className="text-gray-900">{cswMetadata.extent.west.toFixed(4)}</span></div>
                            <div><span className="text-green-700">{tMap('east')}:</span> <span className="text-gray-900">{cswMetadata.extent.east.toFixed(4)}</span></div>
                            <div><span className="text-green-700">{tMap('south')}:</span> <span className="text-gray-900">{cswMetadata.extent.south.toFixed(4)}</span></div>
                            <div><span className="text-green-700">{tMap('north')}:</span> <span className="text-gray-900">{cswMetadata.extent.north.toFixed(4)}</span></div>
                          </div>
                        </div>
                      )}

                      {cswMetadata.contacts && cswMetadata.contacts.length > 0 && (
                        <div className="bg-white rounded-lg p-4 border border-gray-200">
                          <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">{tMap('contacts')}</h4>
                          <div className="space-y-3">
                            {cswMetadata.contacts.map((contact: any, idx: number) => (
                              <div key={idx} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                                <svg className="w-5 h-5 text-gray-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                <div className="flex-1">
                                  {contact.organization && <p className="text-sm font-semibold text-gray-900">{contact.organization}</p>}
                                  {contact.role && <p className="text-xs text-gray-600 capitalize">{contact.role}</p>}
                                  {contact.email && <p className="text-xs text-blue-600 mt-1">{contact.email}</p>}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {cswMetadata.links && cswMetadata.links.length > 0 && (
                        <div className="bg-white rounded-lg p-4 border border-gray-200">
                          <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">{tMap('onlineResources')} ({cswMetadata.links.length})</h4>
                          <div className="space-y-2">
                            {cswMetadata.links.map((link: any, idx: number) => {
                              const isWms = link.href.toLowerCase().includes('wms') &&
                                (link.href.toLowerCase().includes('getcapabilities') || link.protocol?.includes('WMS'));
                              if (isWms) {
                                return (
                                  <button
                                    key={idx}
                                    onClick={async () => {
                                      setCswModalOpen(false);
                                      await loadWmsCapabilities(link.href);
                                    }}
                                    className="w-full flex items-center gap-3 p-3 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 hover:border-blue-400 transition-all group"
                                  >
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-semibold text-blue-900 group-hover:text-blue-700 transition-colors line-clamp-1">{link.title || 'WMS Service'}</p>
                                      {link.protocol && <p className="text-xs text-blue-600 mt-0.5">{link.protocol}</p>}
                                      <p className="text-xs text-blue-400 truncate mt-0.5">{link.href}</p>
                                    </div>
                                    <svg className="w-5 h-5 text-blue-400 group-hover:text-blue-600 flex-shrink-0 transition-all group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                    </svg>
                                  </button>
                                );
                              }
                              return (
                                <a key={idx} href={link.href} target="_blank" rel="noopener noreferrer"
                                  className="flex items-center gap-3 p-3 bg-gray-50 hover:bg-primary-50 rounded-lg border border-gray-200 hover:border-primary-300 transition-all group">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 group-hover:text-primary-700 transition-colors line-clamp-1">{link.title || tMap(getLinkTypeLabelKey(link.href))}</p>
                                    {link.protocol && <p className="text-xs text-gray-700 mt-0.5">{link.protocol}</p>}
                                    <p className="text-xs text-gray-400 truncate mt-0.5">{link.href}</p>
                                  </div>
                                  <svg className="w-5 h-5 text-gray-400 group-hover:text-purple-600 flex-shrink-0 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 4h6m0 0v6m0-6L10 14" />
                                  </svg>
                                </a>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-gray-600">{tMap('noMetadataAvailable')}</p>
                    </div>
                  )}
                </div>

                <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end">
                  <button onClick={() => setCswModalOpen(false)} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium">
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Floating Feedback Button — shown after PoInt search */}
          {pointQuery.trim().length >= 2 && (
            <button
              onClick={() => setFeedbackModalOpen(true)}
              className="fixed bottom-32 right-8 z-[9997] flex items-center gap-2 px-6 py-3 bg-white text-primary-600 rounded-lg shadow-xl border-4 border-primary-600/20 hover:bg-primary-50 hover:shadow-2xl transition-all duration-300 font-bold uppercase text-sm"
              title={tSearch('giveFeedback')}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
              <span className="hidden sm:inline">{tSearch('giveFeedback')}</span>
            </button>
          )}

          {/* Feedback Modal */}
          <FeedbackModal
            isOpen={feedbackModalOpen}
            onClose={() => setFeedbackModalOpen(false)}
            searchQuery={pointQuery.trim() || undefined}
          />

          <Toast toast={toast} onClose={hideToast} />
        </main>

        <Footer />
      </div>
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return getI18nProps(context);
}
