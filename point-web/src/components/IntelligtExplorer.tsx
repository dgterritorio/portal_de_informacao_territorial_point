import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';
import municipalitiesData from '@/data/municipalities.json';

/* -- Types -------------------------------------------------------- */
export interface PesquisaOrientadaData {
  primeiraComponenteQuestao?: string;
  /** SAS may return a plain string or a single-element array. */
  segundaComponenteQuestao?: string | string[];
  bookmarks?: string[];
  conteudo?: string[];
  simplificacao?: string[];
  sinonimos?: string[];
  conceitosAssociados?: string[];
}
export interface CrusData {
  designacaoPlano?: string;
  bookmarks?: string[];
  conteudo?: string[];
  simplificacao?: string[];
  sinonimos?: string[];
  conceitosAssociados?: string[];
}
export interface SrupData {
  designacaoServidao?: string;
  tipologia?: string;
  bookmarks?: string[];
  conteudo?: string[];
  simplificacao?: string[];
  sinonimos?: string[];
  conceitosAssociados?: string[];
}
export interface LimitesIgtData {
  designacaoIgt?: string;
  bookmarks?: string[];
  conteudo?: string[];
  simplificacao?: string[];
  sinonimos?: string[];
  conceitosAssociados?: string[];
}
export interface RefinamentoData {
  area?: string;
  categoria?: string[];
  subcategoria?: string[];
  servidao?: string[];
  outrosRegimes?: string[];
}
export interface JsonData {
  municipio?: string;
  pesquisaOrientada?: PesquisaOrientadaData;
  crus?: CrusData;
  srup?: SrupData;
  limitesIgt?: LimitesIgtData;
  simplificacao?: string[];
  mensagem?: string;
  refinamento?: RefinamentoData;
  imagem?: string;
  tabela?: string;
  anexo?: string;
}
export interface IntelligtResult {
  jsonData?: JsonData;
  pdfDownloadUrl?: string;
  hasPdf?: boolean;
  error?: string;
}

/* -- Constants ---------------------------------------------------- */
const PRIMEIRA_OPTIONS = [
  'Obter PDM consolidado',
  'Obter as dinâmicas existentes',
  'Obter referência no PDM',
];

/* -- Collapsible section helper ----------------------------------- */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 text-sm font-semibold text-gray-700">
        {title}
        <svg className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && <div className="px-4 py-3 text-sm text-gray-700">{children}</div>}
    </div>
  );
}

/* -- Check whether a CRUS / SRUP / LIMITES_IGT object has any visible content - */
function hasSectionContent(data: CrusData | SrupData | LimitesIgtData | undefined): boolean {
  if (!data) return false;
  // designation field (varies per type)
  const designation = (data as CrusData).designacaoPlano
    ?? (data as SrupData).designacaoServidao
    ?? (data as LimitesIgtData).designacaoIgt;
  if (designation && designation.trim()) return true;
  // tipologia (SRUP only)
  if ((data as SrupData).tipologia && (data as SrupData).tipologia!.trim()) return true;
  // common array fields — filter out placeholder "." values
  if ((data.bookmarks ?? []).length > 0) return true;
  if ((data.conteudo ?? []).length > 0) return true;
  if ((data.sinonimos ?? []).filter(s => s !== '.' && s.trim() !== '').length > 0) return true;
  if ((data.conceitosAssociados ?? []).filter(c => c !== '.' && c.trim() !== '').length > 0) return true;
  if ((data.simplificacao ?? []).length > 0) return true;
  return false;
}

/* -- Content with collapse/expand --------------------------------- */
function ContentSection({ content, label }: { content: string[]; label: string }) {
  const [expanded, setExpanded] = useState(false);
  const maxVisible = 3; // show first 3 paragraphs collapsed

  // Split each content item on "|" delimiter for paragraph breaks
  const paragraphs = content.flatMap(c => c.split('|').map(p => p.trim()).filter(Boolean));
  const needsCollapse = paragraphs.length > maxVisible;

  const visible = needsCollapse && !expanded ? paragraphs.slice(0, maxVisible) : paragraphs;

  return (
    <div>
      <p className="font-medium mb-1">{label}:</p>
      <div className="bg-gray-50 rounded-lg p-3 space-y-2">
        {visible.map((p, i) => (
          <p key={i} className="text-sm leading-relaxed">{p}</p>
        ))}
        {needsCollapse && (
          <button type="button" onClick={() => setExpanded(e => !e)}
            className="text-xs text-primary-600 hover:text-primary-700 font-medium mt-1">
            {expanded ? '▲ Mostrar menos' : '▼ Mostrar mais (' + (paragraphs.length - maxVisible) + ' parágrafos)'}
          </button>
        )}
      </div>
    </div>
  );
}

/* -- Synonyms helper (hides placeholder "." values) --------------- */
function renderSynonyms(sinonimos: string[] | undefined, t: ReturnType<typeof useTranslations>) {
  if (!sinonimos || sinonimos.length === 0) return null;
  const filtered = sinonimos.filter(s => s !== '.' && s.trim() !== '');
  if (filtered.length === 0) return null;
  return (
    <div>
      <p className="font-medium mb-1">{t('synonyms')}:</p>
      <ul className="list-disc list-inside space-y-0.5 text-gray-700">
        {filtered.map((s, i) => <li key={i}>{s}</li>)}
      </ul>
    </div>
  );
}

/* -- Related concepts helper (hides placeholder "." values) ------- */
function renderRelatedConcepts(conceitos: string[] | undefined, t: ReturnType<typeof useTranslations>) {
  if (!conceitos || conceitos.length === 0) return null;
  const filtered = conceitos.filter(c => c !== '.' && c.trim() !== '');
  if (filtered.length === 0) return null;
  return (
    <div>
      <p className="font-medium mb-1">{t('relatedConcepts')}:</p>
      <ul className="list-disc list-inside space-y-0.5 text-gray-700">
        {filtered.map((c, i) => <li key={i}>{c}</li>)}
      </ul>
    </div>
  );
}

/* -- Main explorer component -------------------------------------- */
export function IntelligtExplorer() {
  const t = useTranslations('intelligt');

  /* Municipality combobox */
  const [muniSearch, setMuniSearch]     = useState('');
  const [muniOpen,   setMuniOpen]       = useState(false);
  const [municipio,  setMunicipio]      = useState('');
  const muniRef = useRef<HTMLDivElement>(null);

  /* Form fields */
  const [primeiraComponente, setPrimeiraComponente] = useState('');
  const [date,      setDate]      = useState('');  // yyyy-MM-dd (HTML date input format)
  const [dateStart, setDateStart] = useState('');
  const [dateEnd,   setDateEnd]   = useState('');
  const [keyword,   setKeyword]   = useState('');

  /* Request state */
  const [isLoading,   setIsLoading]   = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [result,      setResult]      = useState<IntelligtResult | null>(null);
  const [fieldErrors, setFieldErrors]  = useState<Record<string, string>>({});
  const [apiBaseUrl,  setApiBaseUrl]   = useState('');

  /* Close dropdown on outside click */
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (muniRef.current && !muniRef.current.contains(e.target as Node)) setMuniOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filteredMunis = useMemo(() => {
    const q = muniSearch.toLowerCase();
    return (municipalitiesData as string[]).filter(m => m.toLowerCase().includes(q));
  }, [muniSearch]);

  const selectMuni = (m: string) => { setMunicipio(m); setMuniSearch(m); setMuniOpen(false); };

  /** Today's date in yyyy-MM-dd format (for HTML date input default value). */
  const todayStr = new Date().toISOString().slice(0, 10);

  const resetSegunda = () => { setDate(''); setDateStart(''); setDateEnd(''); setKeyword(''); };

  /** When the user selects a primeira componente, reset the segunda fields. */
  const handlePrimeiraChange = (value: string) => {
    setPrimeiraComponente(value);
    resetSegunda();
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!municipio) e.municipio = t('requiredField');
    if (!primeiraComponente) e.primeiraComponente = t('requiredField');
    if (primeiraComponente === 'Obter PDM consolidado' && !date) e.date = t('requiredField');
    setFieldErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildSegunda = (): unknown => {
    if (primeiraComponente === 'Obter PDM consolidado') return date || undefined;
    if (primeiraComponente === 'Obter as dinâmicas existentes')
      return (dateStart || dateEnd) ? [dateStart || '', dateEnd || ''] : undefined;
    if (primeiraComponente === 'Obter referência no PDM') return keyword || undefined;
    return undefined;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsLoading(true);
    setResult(null);
    try {
      setLoadingStep(t('stepAuth'));
      const config = await loadRuntimeConfig();
      setApiBaseUrl(config.apiBaseUrl);
      setLoadingStep(t('stepRequest'));
      const response = await fetch(`${config.apiBaseUrl}/api/intelligt/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ municipio, primeiraComponente, segundaComponente: buildSegunda() }),
      });
      setLoadingStep(t('stepParsing'));

      // Guard against empty / non-JSON bodies (e.g. 401, 403, 502 gateway errors)
      const text = await response.text();
      if (!text) {
        throw new Error(`HTTP ${response.status} — empty response from server`);
      }
      let data: IntelligtResult;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`HTTP ${response.status} — unexpected response: ${text.substring(0, 120)}`);
      }

      setLoadingStep(t('stepDone'));
      setResult(data);
    } catch (err) {
      setResult({ hasPdf: false, error: err instanceof Error ? err.message : 'Unknown error' });
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  const cls = {
    label: 'block text-sm font-medium text-gray-700 mb-1',
    input: 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
    err:   'mt-1 text-xs text-red-600',
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">

      {/* -- Form card ----------------------------------------------- */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 md:p-8">
        <h2 className="text-xl font-bold text-gray-900 mb-1">{t('formTitle')}</h2>
        <p className="text-sm text-gray-500 mb-6">
          {t('formSubtitle')}
          <a href="https://mapaspt.dgterritorio.gov.pt/mapa/mapaspt" target="_blank" rel="noopener noreferrer" className="text-primary-600 underline hover:text-primary-700">
            {t('formSubtitleLink')}
          </a>
          .
        </p>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">

          {/* Municipality combobox */}
          <div ref={muniRef} className="relative">
            <label className={cls.label}>{t('municipio')} <span className="text-red-500">*</span></label>
            <input
              type="text"
              autoComplete="off"
              placeholder={t('municipioPlaceholder')}
              className={cls.input + (fieldErrors.municipio ? ' border-red-400' : '')}
              value={muniSearch}
              onChange={e => { setMuniSearch(e.target.value); setMunicipio(''); setMuniOpen(true); }}
              onFocus={() => setMuniOpen(true)}
            />
            {fieldErrors.municipio && <p className={cls.err}>{fieldErrors.municipio}</p>}
            {muniOpen && filteredMunis.length > 0 && (
              <ul className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-52 overflow-y-auto text-sm">
                {filteredMunis.slice(0, 50).map(m => (
                  <li key={m} onClick={() => selectMuni(m)}
                    className={`px-3 py-2 cursor-pointer hover:bg-primary-50 hover:text-primary-700 ${municipio === m ? 'bg-primary-50 text-primary-700 font-medium' : 'text-gray-700'}`}>
                    {m}
                  </li>
                ))}
                {filteredMunis.length > 50 && (
                  <li className="px-3 py-2 text-gray-400 text-xs italic">{t('municipioSearch')}</li>
                )}
              </ul>
            )}
          </div>

          {/* Primeira componente */}
          <div>
            <label className={cls.label}>{t('primeiraComponente')} <span className="text-red-500">*</span></label>
            <select
              data-testid="municipality-selector"
              className={cls.input + (fieldErrors.primeiraComponente ? ' border-red-400' : '')}
              value={primeiraComponente}
              onChange={e => handlePrimeiraChange(e.target.value)}
            >
              <option value="">{t('primeiraComponentePlaceholder')}</option>
              {PRIMEIRA_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
            {fieldErrors.primeiraComponente && <p className={cls.err}>{fieldErrors.primeiraComponente}</p>}
          </div>

          {/* Segunda componente — dynamic */}
          {primeiraComponente === 'Obter PDM consolidado' && (
            <div>
              <label htmlFor="intelligt-date" className={cls.label}>{t('date')} <span className="text-red-500">*</span></label>
              <input
                id="intelligt-date"
                type="date"
                className={cls.input + (fieldErrors.date ? ' border-red-400' : '')}
                value={date}
                onChange={e => setDate(e.target.value)}
              />
              {fieldErrors.date && <p className={cls.err}>{fieldErrors.date}</p>}
            </div>
          )}

          {primeiraComponente === 'Obter as dinâmicas existentes' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={cls.label}>{t('dateStart')}</label>
                  <input type="date" className={cls.input} value={dateStart} onChange={e => setDateStart(e.target.value)} />
                </div>
                <div>
                  <label className={cls.label}>{t('dateEnd')}</label>
                  <input type="date" className={cls.input} value={dateEnd} onChange={e => setDateEnd(e.target.value)} />
                </div>
              </div>
              <p className="text-xs text-gray-500">{t('dateHint.between')}</p>
            </div>
          )}

          {primeiraComponente === 'Obter referência no PDM' && (
            <div>
              <label className={cls.label}>{t('keyword')}</label>
              <input type="text" className={cls.input} placeholder={t('keywordPlaceholder')} value={keyword} onChange={e => setKeyword(e.target.value)} />
            </div>
          )}

          {/* Submit button */}
          <div className="pt-2">
            <button type="submit" disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-300 text-white font-semibold rounded-lg transition-colors duration-200">
              {isLoading ? (
                <>
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  {loadingStep || t('submitting')}
                </>
              ) : t('submit')}
            </button>
          </div>

          {/* Disclaimer */}
          <p className="mt-4 text-xs text-gray-500 leading-relaxed">
            {t('disclaimer')}
            <a href="https://snit.dgterritorio.gov.pt" target="_blank" rel="noopener noreferrer" className="text-primary-600 underline hover:text-primary-700">
              {t('disclaimerLink')}
            </a>
            {t('disclaimerAfter')}
          </p>
        </form>
      </div>

      {/* -- Result section -------------------------------------------- */}
      {result && (
        <div className="mt-6 space-y-4">

          {/* Error state */}
          {result.error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-5">
              <h3 className="font-sans text-sm font-semibold text-red-700 mb-1">{t('errorTitle')}</h3>
              <p className="text-sm text-red-600">{result.error}</p>
              <button onClick={() => setResult(null)} className="mt-3 text-xs text-red-500 underline">{t('errorRetry')}</button>
            </div>
          )}

          {!result.error && (
            <>
              <h3 className="text-lg font-bold text-gray-900">{t('resultTitle')}</h3>

              {/* Short disclaimer */}
              <p className="text-xs text-gray-500 italic leading-relaxed">
                {t('disclaimerShort')}
                <a href="https://snit.dgterritorio.gov.pt" target="_blank" rel="noopener noreferrer" className="text-primary-600 underline hover:text-primary-700">
                  {t('disclaimerShortLink')}
                </a>
                {t('disclaimerShortAfter')}
              </p>

              {/* PDF download — primary action */}
              {result.hasPdf && result.pdfDownloadUrl ? (
                <div className="bg-primary-50 border border-primary-200 rounded-xl p-5 flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <p className="font-semibold text-primary-800">{t('downloadPdf')}</p>
                    <p className="text-xs text-primary-600 mt-0.5">{t('downloadPdfHint')}</p>
                  </div>
                  <a href={apiBaseUrl + result.pdfDownloadUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    {t('downloadPdf')}
                  </a>
                </div>
              ) : primeiraComponente === 'Obter PDM consolidado' && (
                <p className="text-sm text-gray-500 italic">{t('noPdfAvailable')}</p>
              )}

              {/* Pesquisa Orientada */}
              {result.jsonData?.pesquisaOrientada && (
                <Section title={t('pesquisaOrientada')}>
                  <div className="space-y-3">
                    {result.jsonData.pesquisaOrientada.primeiraComponenteQuestao && (
                      <p><span className="font-medium">{t('firstComponent')}:</span> {result.jsonData.pesquisaOrientada.primeiraComponenteQuestao}</p>
                    )}
                    {(() => {
                      const scq = result.jsonData.pesquisaOrientada.segundaComponenteQuestao;
                      if (!scq) return null;
                      const display = Array.isArray(scq) ? scq.join(', ') : scq;
                      if (!display.trim()) return null;
                      return <p><span className="font-medium">{t('secondComponent')}:</span> {display}</p>;
                    })()}
                    {(result.jsonData.pesquisaOrientada.bookmarks ?? []).length > 0 && (
                      <div>
                        <p className="font-medium mb-1">{t('bookmarks')}:</p>
                        <ul className="list-disc list-inside space-y-0.5 text-gray-700">
                          {result.jsonData.pesquisaOrientada.bookmarks!.map((b, i) => <li key={i}>{b}</li>)}
                        </ul>
                      </div>
                    )}
                    {(result.jsonData.pesquisaOrientada.conteudo ?? []).length > 0 && (
                      <ContentSection content={result.jsonData.pesquisaOrientada.conteudo!} label={t('content')} />
                    )}
                    {renderSynonyms(result.jsonData.pesquisaOrientada.sinonimos, t)}
                    {renderRelatedConcepts(result.jsonData.pesquisaOrientada.conceitosAssociados, t)}
                    {(result.jsonData.pesquisaOrientada.simplificacao ?? []).length > 0 && (
                      <div>
                        <p className="font-medium mb-1">{t('simplification')}:</p>
                        <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 space-y-1">
                          {result.jsonData.pesquisaOrientada.simplificacao!.map((s, i) => <p key={i} className="text-sm">{s}</p>)}
                        </div>
                      </div>
                    )}
                  </div>
                </Section>
              )}

              {/* CRUS — only shown for "Obter PDM consolidado" when there is meaningful content */}
              {primeiraComponente === 'Obter PDM consolidado' && hasSectionContent(result.jsonData?.crus) && (
                <Section title={t('crusSection')}>
                  <div className="space-y-3">
                    {result.jsonData!.crus!.designacaoPlano && result.jsonData!.crus!.designacaoPlano.trim() && (
                      <p><span className="font-medium">{t('designacaoPlano')}:</span> {result.jsonData!.crus!.designacaoPlano}</p>
                    )}
                    {(result.jsonData!.crus!.bookmarks ?? []).length > 0 && (
                      <div>
                        <p className="font-medium mb-1">{t('bookmarks')}:</p>
                        <ul className="list-disc list-inside space-y-0.5 text-gray-700">
                          {result.jsonData!.crus!.bookmarks!.map((b, i) => <li key={i}>{b}</li>)}
                        </ul>
                      </div>
                    )}
                    {(result.jsonData!.crus!.conteudo ?? []).length > 0 && (
                      <ContentSection content={result.jsonData!.crus!.conteudo!} label={t('content')} />
                    )}
                    {renderSynonyms(result.jsonData!.crus!.sinonimos, t)}
                    {renderRelatedConcepts(result.jsonData!.crus!.conceitosAssociados, t)}
                    {(result.jsonData!.crus!.simplificacao ?? []).length > 0 && (
                      <div>
                        <p className="font-medium mb-1">{t('simplification')}:</p>
                        <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 space-y-1">
                          {result.jsonData!.crus!.simplificacao!.map((s, i) => <p key={i} className="text-sm">{s}</p>)}
                        </div>
                      </div>
                    )}
                  </div>
                </Section>
              )}

              {/* SRUP — only shown when there is meaningful content */}
              {hasSectionContent(result.jsonData?.srup) && (
                <Section title={t('srupSection')}>
                  <div className="space-y-3">
                    {result.jsonData!.srup!.designacaoServidao && result.jsonData!.srup!.designacaoServidao.trim() && (
                      <p><span className="font-medium">{t('designacaoServidao')}:</span> {result.jsonData!.srup!.designacaoServidao}</p>
                    )}
                    {result.jsonData!.srup!.tipologia && result.jsonData!.srup!.tipologia.trim() && (
                      <p><span className="font-medium">{t('tipologia')}:</span> {result.jsonData!.srup!.tipologia}</p>
                    )}
                    {(result.jsonData!.srup!.bookmarks ?? []).length > 0 && (
                      <div>
                        <p className="font-medium mb-1">{t('bookmarks')}:</p>
                        <ul className="list-disc list-inside space-y-0.5 text-gray-700">
                          {result.jsonData!.srup!.bookmarks!.map((b, i) => <li key={i}>{b}</li>)}
                        </ul>
                      </div>
                    )}
                    {(result.jsonData!.srup!.conteudo ?? []).length > 0 && (
                      <ContentSection content={result.jsonData!.srup!.conteudo!} label={t('content')} />
                    )}
                    {renderSynonyms(result.jsonData!.srup!.sinonimos, t)}
                    {renderRelatedConcepts(result.jsonData!.srup!.conceitosAssociados, t)}
                    {(result.jsonData!.srup!.simplificacao ?? []).length > 0 && (
                      <div>
                        <p className="font-medium mb-1">{t('simplification')}:</p>
                        <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 space-y-1">
                          {result.jsonData!.srup!.simplificacao!.map((s, i) => <p key={i} className="text-sm">{s}</p>)}
                        </div>
                      </div>
                    )}
                  </div>
                </Section>
              )}

              {/* LIMITES_IGT — only shown when there is meaningful content */}
              {hasSectionContent(result.jsonData?.limitesIgt) && (
                <Section title={t('limitesIgtSection')}>
                  <div className="space-y-3">
                    {result.jsonData!.limitesIgt!.designacaoIgt && result.jsonData!.limitesIgt!.designacaoIgt.trim() && (
                      <p><span className="font-medium">{t('designacaoIgt')}:</span> {result.jsonData!.limitesIgt!.designacaoIgt}</p>
                    )}
                    {(result.jsonData!.limitesIgt!.bookmarks ?? []).length > 0 && (
                      <div>
                        <p className="font-medium mb-1">{t('bookmarks')}:</p>
                        <ul className="list-disc list-inside space-y-0.5 text-gray-700">
                          {result.jsonData!.limitesIgt!.bookmarks!.map((b, i) => <li key={i}>{b}</li>)}
                        </ul>
                      </div>
                    )}
                    {(result.jsonData!.limitesIgt!.conteudo ?? []).length > 0 && (
                      <ContentSection content={result.jsonData!.limitesIgt!.conteudo!} label={t('content')} />
                    )}
                    {renderSynonyms(result.jsonData!.limitesIgt!.sinonimos, t)}
                    {renderRelatedConcepts(result.jsonData!.limitesIgt!.conceitosAssociados, t)}
                    {(result.jsonData!.limitesIgt!.simplificacao ?? []).length > 0 && (
                      <div>
                        <p className="font-medium mb-1">{t('simplification')}:</p>
                        <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 space-y-1">
                          {result.jsonData!.limitesIgt!.simplificacao!.map((s, i) => <p key={i} className="text-sm">{s}</p>)}
                        </div>
                      </div>
                    )}
                  </div>
                </Section>
              )}

              {/* AI simplification (top-level) */}
              {(result.jsonData?.simplificacao ?? []).length > 0 && (
                <Section title={t('simplification')}>
                  <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 space-y-1">
                    {result.jsonData!.simplificacao!.map((s, i) => <p key={i}>{s}</p>)}
                  </div>
                  {result.jsonData?.mensagem && <p className="mt-2 text-xs text-gray-400 italic">{result.jsonData.mensagem}</p>}
                  <p className="mt-1 text-xs text-blue-400 italic">{t('aiMessage')}</p>
                </Section>
              )}

              {/* Refinamento — only shown for "Obter PDM consolidado" */}
              {primeiraComponente === 'Obter PDM consolidado' && result.jsonData?.refinamento && (
                <Section title={t('refinement')}>
                  <div className="space-y-2">
                    {/* area is a string (e.g. " ") — only show if non-blank */}
                    {result.jsonData.refinamento.area && result.jsonData.refinamento.area.trim() && (
                      <div>
                        <p className="font-medium">{t('areas')}:</p>
                        <p className="text-gray-600">{result.jsonData.refinamento.area}</p>
                      </div>
                    )}
                    {(
                      [
                        ['categoria',    t('categories')],
                        ['subcategoria', t('subcategories')],
                        ['servidao',     t('easements')],
                        ['outrosRegimes',t('otherRegimes')],
                      ] as [keyof RefinamentoData, string][]
                    ).map(([key, label]) => {
                      const vals = result.jsonData?.refinamento?.[key];
                      if (!vals || !Array.isArray(vals) || vals.length === 0) return null;
                      return (
                        <div key={key}>
                          <p className="font-medium">{label}:</p>
                          <ul className="list-disc list-inside text-gray-600 space-y-0.5">
                            {vals.map((v: string, i: number) => <li key={i}>{v}</li>)}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </Section>
              )}

              {/* No data at all — check all sections for meaningful content */}
              {!result.jsonData?.pesquisaOrientada
                && !hasSectionContent(result.jsonData?.crus)
                && !hasSectionContent(result.jsonData?.srup)
                && !hasSectionContent(result.jsonData?.limitesIgt)
                && !result.hasPdf && (
                <p className="text-sm text-gray-500 text-center py-6">{t('noResults')}</p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
