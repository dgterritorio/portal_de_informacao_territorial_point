import React, { useEffect, useState, useCallback } from 'react';
import {
  RichCatalogEntry,
  CreateCatalogEntryPayload,
  adminGetCatalogEntry,
  adminCreateCatalogEntry,
  adminUpdateCatalogEntry,
  Persona,
  CatalogVocabularyDto,
  getFilterTemas,
  getFilterTiposConteudo,
  getFilterSistemasFonte,
  getFilterPublicosAlvo,
  getFilterAmbitosTerritoriais,
} from '@/lib/catalogApi';
import { CatalogResultCard } from '@/components/CatalogResultCard';

interface CatalogEntryEditorProps {
  entryId: number | null; // null = creating new
  onClose: () => void;
  onSaved: (entry: RichCatalogEntry) => void;
}

// ---------------------------------------------------------------------------
// Form state — mirrors RichCatalogEntry editable fields
// ---------------------------------------------------------------------------
interface FormState {
  // Tab 1 – Identificação
  titulo: string;
  sigla: string;
  designacaoCompleta: string;
  descricaoCurta: string;
  useEstRecursoPara: string;

  // Tab 2 – Classificação
  temaPrincipal: string;
  tipoRecurso: string;
  sistemaFonte: string[];
  publicoAlvo: string[];
  necessidadesAcoes: string[];
  ambitoTerritorial: string;
  disponibilidadeAcesso: string[];

  // Tab 3 – Pesquisa
  questoesAssociadas: string[];
  palavrasChave: string[];

  // Tab 4 – Links
  linkPrincipal: string;
  linkMapa: string;
  linkDownload: string;
  linkMetadados: string;
  linkApiWebservice: string;
  linkDocumentacao: string;

  // Tab 5 – Manutenção
  catalogId: string;
  estadoEntrada: RichCatalogEntry['estadoEntrada'];
  language: string;
  prioridadeResultados: string;
  persona: Persona;
  displayOrder: number;
  featuredOnHome: boolean;

  // Tab 6 – Apresentação
  badgeTexto: string;
  imagemUrl: string;
  textoAlternativoImagem: string;
}

const DEFAULT_FORM: FormState = {
  titulo: '',
  sigla: '',
  designacaoCompleta: '',
  descricaoCurta: '',
  useEstRecursoPara: '',

  temaPrincipal: '',
  tipoRecurso: '',
  sistemaFonte: [],
  publicoAlvo: [],
  necessidadesAcoes: [],
  ambitoTerritorial: '',
  disponibilidadeAcesso: [],

  questoesAssociadas: [],
  palavrasChave: [],

  linkPrincipal: '',
  linkMapa: '',
  linkDownload: '',
  linkMetadados: '',
  linkApiWebservice: '',
  linkDocumentacao: '',

  catalogId: '',
  estadoEntrada: 'Rascunho',
  language: 'pt',
  prioridadeResultados: '',
  persona: 'ALL',
  displayOrder: 0,
  featuredOnHome: false,

  badgeTexto: '',
  imagemUrl: '',
  textoAlternativoImagem: '',
};

function formToEntry(form: FormState): CreateCatalogEntryPayload {
  return {
    titulo: form.titulo,
    sigla: form.sigla || undefined,
    designacaoCompleta: form.designacaoCompleta || undefined,
    descricaoCurta: form.descricaoCurta,
    useEstRecursoPara: form.useEstRecursoPara || undefined,

    temaPrincipal: form.temaPrincipal || undefined,
    tipoRecurso: form.tipoRecurso || undefined,
    sistemaFonte: form.sistemaFonte.length > 0 ? form.sistemaFonte : undefined,
    publicoAlvo: form.publicoAlvo.length > 0 ? form.publicoAlvo : undefined,
    necessidadesAcoes: form.necessidadesAcoes.length > 0 ? form.necessidadesAcoes : undefined,
    ambitoTerritorial: form.ambitoTerritorial || undefined,
    disponibilidadeAcesso: form.disponibilidadeAcesso.length > 0 ? form.disponibilidadeAcesso : undefined,

    questoesAssociadas: form.questoesAssociadas.filter(Boolean).length > 0 ? form.questoesAssociadas.filter(Boolean) : undefined,
    palavrasChave: form.palavrasChave.filter(Boolean).length > 0 ? form.palavrasChave.filter(Boolean) : undefined,

    linkPrincipal: form.linkPrincipal || undefined,
    linkMapa: form.linkMapa || undefined,
    linkDownload: form.linkDownload || undefined,
    linkMetadados: form.linkMetadados || undefined,
    linkApiWebservice: form.linkApiWebservice || undefined,
    linkDocumentacao: form.linkDocumentacao || undefined,

    catalogId: form.catalogId || undefined,
    estadoEntrada: form.estadoEntrada,
    language: form.language || 'pt',
    prioridadeResultados: (form.prioridadeResultados as RichCatalogEntry['prioridadeResultados']) || undefined,
    persona: form.persona,
    displayOrder: form.displayOrder,
    featuredOnHome: form.featuredOnHome,

    badgeTexto: form.badgeTexto || undefined,
    imagemUrl: form.imagemUrl || undefined,
    textoAlternativoImagem: form.textoAlternativoImagem || undefined,
  };
}

function entryToForm(entry: RichCatalogEntry): FormState {
  return {
    titulo: entry.titulo || '',
    sigla: entry.sigla || '',
    designacaoCompleta: entry.designacaoCompleta || '',
    descricaoCurta: entry.descricaoCurta || '',
    useEstRecursoPara: entry.useEstRecursoPara || '',

    temaPrincipal: entry.temaPrincipal || '',
    tipoRecurso: entry.tipoRecurso || '',
    sistemaFonte: entry.sistemaFonte || [],
    publicoAlvo: entry.publicoAlvo || [],
    necessidadesAcoes: entry.necessidadesAcoes || [],
    ambitoTerritorial: entry.ambitoTerritorial || '',
    disponibilidadeAcesso: entry.disponibilidadeAcesso || [],

    questoesAssociadas: entry.questoesAssociadas || [],
    palavrasChave: entry.palavrasChave || [],

    linkPrincipal: entry.linkPrincipal || '',
    linkMapa: entry.linkMapa || '',
    linkDownload: entry.linkDownload || '',
    linkMetadados: entry.linkMetadados || '',
    linkApiWebservice: entry.linkApiWebservice || '',
    linkDocumentacao: entry.linkDocumentacao || '',

    catalogId: entry.catalogId || '',
    estadoEntrada: entry.estadoEntrada || 'Rascunho',
    language: entry.language || 'pt',
    prioridadeResultados: entry.prioridadeResultados || '',
    persona: entry.persona || 'ALL',
    displayOrder: entry.displayOrder ?? 0,
    featuredOnHome: entry.featuredOnHome ?? false,

    badgeTexto: entry.badgeTexto || '',
    imagemUrl: entry.imagemUrl || '',
    textoAlternativoImagem: entry.textoAlternativoImagem || '',
  };
}

function formToPreviewEntry(form: FormState, id: number | null): RichCatalogEntry {
  return {
    id: id ?? 0,
    titulo: form.titulo || 'Sem título',
    sigla: form.sigla || undefined,
    designacaoCompleta: form.designacaoCompleta || undefined,
    descricaoCurta: form.descricaoCurta || '',
    useEstRecursoPara: form.useEstRecursoPara || undefined,
    temaPrincipal: form.temaPrincipal || undefined,
    tipoRecurso: form.tipoRecurso || undefined,
    sistemaFonte: form.sistemaFonte.length > 0 ? form.sistemaFonte : undefined,
    publicoAlvo: form.publicoAlvo,
    necessidadesAcoes: form.necessidadesAcoes,
    ambitoTerritorial: form.ambitoTerritorial || undefined,
    disponibilidadeAcesso: form.disponibilidadeAcesso,
    questoesAssociadas: form.questoesAssociadas.filter(Boolean),
    palavrasChave: form.palavrasChave.filter(Boolean),
    linkPrincipal: form.linkPrincipal || undefined,
    linkMapa: form.linkMapa || undefined,
    linkDownload: form.linkDownload || undefined,
    linkMetadados: form.linkMetadados || undefined,
    linkApiWebservice: form.linkApiWebservice || undefined,
    linkDocumentacao: form.linkDocumentacao || undefined,
    badgeTexto: form.badgeTexto || undefined,
    imagemUrl: form.imagemUrl || undefined,
    textoAlternativoImagem: form.textoAlternativoImagem || undefined,
    catalogId: form.catalogId || undefined,
    estadoEntrada: form.estadoEntrada,
    language: form.language,
    prioridadeResultados: (form.prioridadeResultados as RichCatalogEntry['prioridadeResultados']) || undefined,
    persona: form.persona,
    displayOrder: form.displayOrder,
    featuredOnHome: form.featuredOnHome,
  };
}

// ---------------------------------------------------------------------------
// Reusable form field components
// ---------------------------------------------------------------------------
interface FieldProps {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
}
const Field: React.FC<FieldProps> = ({ label, required, children, hint }) => (
  <div className="flex flex-col gap-1">
    <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
      {label}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
    {children}
    {hint && <span className="text-xs text-gray-400">{hint}</span>}
  </div>
);

const inputClass =
  'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white';
const textareaClass =
  'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white resize-none';

interface DynamicListProps {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
}
const DynamicList: React.FC<DynamicListProps> = ({ label, items, onChange, placeholder }) => {
  const addItem = () => onChange([...items, '']);
  const removeItem = (idx: number) => onChange(items.filter((_, i) => i !== idx));
  const updateItem = (idx: number, val: string) =>
    onChange(items.map((item, i) => (i === idx ? val : item)));

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">{label}</label>
        <button
          type="button"
          onClick={addItem}
          className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Adicionar
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <input
              type="text"
              value={item}
              onChange={e => updateItem(idx, e.target.value)}
              placeholder={placeholder}
              className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
            <button
              type="button"
              onClick={() => removeItem(idx)}
              className="text-red-400 hover:text-red-600 p-1 rounded transition-colors flex-shrink-0"
              title="Remover"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
        {items.length === 0 && (
          <span className="text-xs text-gray-400 italic">Nenhum item. Clique em Adicionar.</span>
        )}
      </div>
    </div>
  );
};

// Multi-value checkbox selector backed by vocabulary options
interface MultiCheckboxFieldProps {
  label: string;
  options: CatalogVocabularyDto[];
  values: string[];
  onChange: (values: string[]) => void;
  hint?: string;
}
const MultiCheckboxField: React.FC<MultiCheckboxFieldProps> = ({ label, options, values, onChange, hint }) => {
  const toggle = (value: string) => {
    onChange(values.includes(value) ? values.filter(v => v !== value) : [...values, value]);
  };
  // Values not in vocabulary (custom/legacy) — editable via DynamicList
  const knownValues = new Set(options.map(o => o.value));
  const customValues = values.filter(v => !knownValues.has(v));

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
        {label}
        {values.length > 0 && (
          <span className="ml-2 normal-case font-normal text-blue-600">{values.length} selecionado{values.length !== 1 ? 's' : ''}</span>
        )}
      </label>
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <div className="grid grid-cols-2 gap-px bg-gray-100 max-h-52 overflow-y-auto p-px">
          {options.map(opt => {
            const checked = values.includes(opt.value);
            return (
              <label
                key={opt.value}
                className={`flex items-center gap-2 px-3 py-2 text-sm cursor-pointer transition-colors bg-white hover:bg-blue-50 ${checked ? 'text-blue-700 font-medium' : 'text-gray-700'}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(opt.value)}
                  className="w-3.5 h-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 flex-shrink-0"
                />
                <span className="truncate">{opt.labelPt}</span>
              </label>
            );
          })}
        </div>
        {customValues.length > 0 && (
          <div className="border-t border-gray-200 px-3 py-2 bg-yellow-50">
            <p className="text-xs text-yellow-700 font-medium mb-1.5">Valores personalizados</p>
            <div className="flex flex-wrap gap-1.5">
              {customValues.map(v => (
                <span key={v} className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-800 text-xs px-2 py-0.5 rounded-full">
                  {v}
                  <button type="button" onClick={() => onChange(values.filter(x => x !== v))} className="hover:text-red-600">×</button>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
      {hint && <span className="text-xs text-gray-400">{hint}</span>}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Tab definitions
// ---------------------------------------------------------------------------
const TABS = [
  { id: 1, label: 'Identificação' },
  { id: 2, label: 'Classificação' },
  { id: 3, label: 'Pesquisa' },
  { id: 4, label: 'Links' },
  { id: 5, label: 'Manutenção' },
  { id: 6, label: 'Apresentação' },
];

interface Vocabs {
  temas: CatalogVocabularyDto[];
  tiposConteudo: CatalogVocabularyDto[];
  sistemasFonte: CatalogVocabularyDto[];
  publicosAlvo: CatalogVocabularyDto[];
  ambitosTerritoriais: CatalogVocabularyDto[];
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export const CatalogEntryEditor: React.FC<CatalogEntryEditorProps> = ({
  entryId,
  onClose,
  onSaved,
}) => {
  const [activeTab, setActiveTab] = useState(1);
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [loadingEntry, setLoadingEntry] = useState(false);
  const [entryLoadError, setEntryLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [vocabs, setVocabs] = useState<Vocabs>({
    temas: [], tiposConteudo: [], sistemasFonte: [], publicosAlvo: [], ambitosTerritoriais: [],
  });

  // Load vocabularies once
  useEffect(() => {
    Promise.all([
      getFilterTemas(),
      getFilterTiposConteudo(),
      getFilterSistemasFonte(),
      getFilterPublicosAlvo(),
      getFilterAmbitosTerritoriais(),
    ]).then(([temas, tiposConteudo, sistemasFonte, publicosAlvo, ambitosTerritoriais]) => {
      setVocabs({ temas, tiposConteudo, sistemasFonte, publicosAlvo, ambitosTerritoriais });
    }).catch(() => {
      // Vocabulary loading is best-effort; selects remain functional with empty lists
    });
  }, []);

  // Load existing entry on mount
  useEffect(() => {
    if (entryId !== null) {
      setLoadingEntry(true);
      setEntryLoadError(null);
      adminGetCatalogEntry(entryId)
        .then(entry => {
          if (entry) {
            setForm(entryToForm(entry));
          } else {
            setEntryLoadError('Entrada não encontrada ou sem permissão de acesso.');
          }
        })
        .catch(() => {
          setEntryLoadError('Erro ao carregar a entrada. Tente novamente.');
        })
        .finally(() => setLoadingEntry(false));
    } else {
      setForm(DEFAULT_FORM);
      setEntryLoadError(null);
    }
  }, [entryId]);

  const setField = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
  }, []);

  const previewEntry = formToPreviewEntry(form, entryId);

  const handleSave = async (asDraft = false) => {
    setSaving(true);
    setSaveError(null);
    try {
      const payload = formToEntry(form);
      if (asDraft) {
        payload.estadoEntrada = 'Rascunho';
      }
      let result: RichCatalogEntry;
      if (entryId !== null) {
        result = await adminUpdateCatalogEntry(entryId, payload);
      } else {
        result = await adminCreateCatalogEntry(payload);
      }
      onSaved(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao guardar a entrada.';
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  };

  if (loadingEntry) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-4 border-blue-600" />
      </div>
    );
  }

  if (entryLoadError) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-400 mb-4">{entryLoadError}</p>
        <button onClick={onClose} className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20">
          Voltar à lista
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Two-column layout */}
      <div className="flex flex-1 min-h-0 overflow-hidden" style={{ height: 'calc(100vh - 200px)' }}>
        {/* ── LEFT: tab form ── */}
        <div className="flex flex-col flex-1 overflow-hidden border-r border-gray-200 bg-white">
          {/* Tab bar */}
          <div className="flex border-b border-gray-200 bg-gray-50 overflow-x-auto flex-shrink-0">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-5 py-3 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-700 bg-white'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className="mr-1.5 text-xs text-gray-400">{tab.id}.</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto p-6">

            {/* ── Tab 1: Identificação ── */}
            {activeTab === 1 && (
              <div className="flex flex-col gap-5">
                <h3 className="text-base font-semibold text-gray-800">Identificação</h3>
                <Field label="Título" required>
                  <input
                    type="text"
                    value={form.titulo}
                    onChange={e => setField('titulo', e.target.value)}
                    className={inputClass}
                    placeholder="Ex: Sistema Nacional de Informação Geográfica"
                  />
                </Field>
                <Field label="Sigla">
                  <input
                    type="text"
                    value={form.sigla}
                    onChange={e => setField('sigla', e.target.value)}
                    className={inputClass}
                    placeholder="Ex: SNIG"
                  />
                </Field>
                <Field label="Designação completa">
                  <input
                    type="text"
                    value={form.designacaoCompleta}
                    onChange={e => setField('designacaoCompleta', e.target.value)}
                    className={inputClass}
                    placeholder="Nome oficial completo"
                  />
                </Field>
                <Field label="Descrição curta" required>
                  <textarea
                    rows={3}
                    value={form.descricaoCurta}
                    onChange={e => setField('descricaoCurta', e.target.value)}
                    className={textareaClass}
                    placeholder="Breve descrição do recurso..."
                  />
                </Field>
                <Field label="Use este recurso para" hint="Texto de orientação apresentado no cartão">
                  <textarea
                    rows={2}
                    value={form.useEstRecursoPara}
                    onChange={e => setField('useEstRecursoPara', e.target.value)}
                    className={textareaClass}
                    placeholder="Ex: Aceder a dados cartográficos nacionais..."
                  />
                </Field>
              </div>
            )}

            {/* ── Tab 2: Classificação ── */}
            {activeTab === 2 && (
              <div className="flex flex-col gap-5">
                <h3 className="text-base font-semibold text-gray-800">Classificação</h3>

                <Field label="Tema principal">
                  <select
                    value={form.temaPrincipal}
                    onChange={e => setField('temaPrincipal', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">— Sem tema —</option>
                    {vocabs.temas.map(o => (
                      <option key={o.value} value={o.value}>{o.labelPt}</option>
                    ))}
                    {form.temaPrincipal && !vocabs.temas.some(o => o.value === form.temaPrincipal) && (
                      <option value={form.temaPrincipal}>{form.temaPrincipal} (personalizado)</option>
                    )}
                  </select>
                </Field>

                <Field label="Tipo de recurso">
                  <select
                    value={form.tipoRecurso}
                    onChange={e => setField('tipoRecurso', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">— Sem tipo —</option>
                    {vocabs.tiposConteudo.map(o => (
                      <option key={o.value} value={o.value}>{o.labelPt}</option>
                    ))}
                    {form.tipoRecurso && !vocabs.tiposConteudo.some(o => o.value === form.tipoRecurso) && (
                      <option value={form.tipoRecurso}>{form.tipoRecurso} (personalizado)</option>
                    )}
                  </select>
                </Field>

                <MultiCheckboxField
                  label="Sistema fonte"
                  options={vocabs.sistemasFonte}
                  values={form.sistemaFonte}
                  onChange={vals => setField('sistemaFonte', vals)}
                />

                <Field label="Âmbito territorial">
                  <select
                    value={form.ambitoTerritorial}
                    onChange={e => setField('ambitoTerritorial', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">— Sem âmbito —</option>
                    {vocabs.ambitosTerritoriais.map(o => (
                      <option key={o.value} value={o.value}>{o.labelPt}</option>
                    ))}
                    {form.ambitoTerritorial && !vocabs.ambitosTerritoriais.some(o => o.value === form.ambitoTerritorial) && (
                      <option value={form.ambitoTerritorial}>{form.ambitoTerritorial} (personalizado)</option>
                    )}
                  </select>
                </Field>

                <MultiCheckboxField
                  label="Público-alvo"
                  options={vocabs.publicosAlvo}
                  values={form.publicoAlvo}
                  onChange={vals => setField('publicoAlvo', vals)}
                />

                <DynamicList
                  label="Necessidades / ações"
                  items={form.necessidadesAcoes}
                  onChange={items => setField('necessidadesAcoes', items)}
                  placeholder="Ex: Descarregar dados"
                />

                <DynamicList
                  label="Disponibilidade / acesso"
                  items={form.disponibilidadeAcesso}
                  onChange={items => setField('disponibilidadeAcesso', items)}
                  placeholder="Ex: Download, API/webservice, Visualização"
                />
              </div>
            )}

            {/* ── Tab 3: Pesquisa ── */}
            {activeTab === 3 && (
              <div className="flex flex-col gap-5">
                <h3 className="text-base font-semibold text-gray-800">Pesquisa</h3>
                <DynamicList
                  label="Questões associadas"
                  items={form.questoesAssociadas}
                  onChange={items => setField('questoesAssociadas', items)}
                  placeholder="Ex: Como aceder a dados cartográficos?"
                />
                <DynamicList
                  label="Palavras-chave"
                  items={form.palavrasChave}
                  onChange={items => setField('palavrasChave', items)}
                  placeholder="Ex: cartografia, SNIG, mapas"
                />
              </div>
            )}

            {/* ── Tab 4: Links ── */}
            {activeTab === 4 && (
              <div className="flex flex-col gap-5">
                <h3 className="text-base font-semibold text-gray-800">Links</h3>
                <Field label="Link principal">
                  <input
                    type="url"
                    value={form.linkPrincipal}
                    onChange={e => setField('linkPrincipal', e.target.value)}
                    className={inputClass}
                    placeholder="https://..."
                  />
                </Field>
                <Field label="Link mapa">
                  <input
                    type="url"
                    value={form.linkMapa}
                    onChange={e => setField('linkMapa', e.target.value)}
                    className={inputClass}
                    placeholder="https://..."
                  />
                </Field>
                <Field label="Link download">
                  <input
                    type="url"
                    value={form.linkDownload}
                    onChange={e => setField('linkDownload', e.target.value)}
                    className={inputClass}
                    placeholder="https://..."
                  />
                </Field>
                <Field label="Link metadados">
                  <input
                    type="url"
                    value={form.linkMetadados}
                    onChange={e => setField('linkMetadados', e.target.value)}
                    className={inputClass}
                    placeholder="https://..."
                  />
                </Field>
                <Field
                  label="API / Webservice"
                  hint={'Suporta formato múltiplo: "Nome|URL; Nome2|URL2"'}
                >
                  <input
                    type="text"
                    value={form.linkApiWebservice}
                    onChange={e => setField('linkApiWebservice', e.target.value)}
                    className={inputClass}
                    placeholder="https://... ou Nome|https://...; Nome2|https://..."
                  />
                </Field>
                <Field label="Link documentação">
                  <input
                    type="url"
                    value={form.linkDocumentacao}
                    onChange={e => setField('linkDocumentacao', e.target.value)}
                    className={inputClass}
                    placeholder="https://..."
                  />
                </Field>
              </div>
            )}

            {/* ── Tab 5: Manutenção ── */}
            {activeTab === 5 && (
              <div className="flex flex-col gap-5">
                <h3 className="text-base font-semibold text-gray-800">Manutenção</h3>
                <Field label="Catalog ID" hint="Identificador legível: CAT-001">
                  <input
                    type="text"
                    value={form.catalogId}
                    onChange={e => setField('catalogId', e.target.value)}
                    className={inputClass}
                    placeholder="CAT-001"
                  />
                </Field>
                <Field label="Estado da entrada" required>
                  <select
                    value={form.estadoEntrada}
                    onChange={e => setField('estadoEntrada', e.target.value as FormState['estadoEntrada'])}
                    className={inputClass}
                  >
                    <option value="Rascunho">Rascunho</option>
                    <option value="Ativo">Ativo</option>
                    <option value="Inativo">Inativo</option>
                  </select>
                </Field>
                <Field label="Língua" required>
                  <select
                    value={form.language}
                    onChange={e => setField('language', e.target.value)}
                    className={inputClass}
                  >
                    <option value="pt">Português (pt)</option>
                    <option value="en">Inglês (en)</option>
                  </select>
                </Field>
                <Field label="Prioridade de resultados">
                  <select
                    value={form.prioridadeResultados}
                    onChange={e => setField('prioridadeResultados', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">— Sem prioridade —</option>
                    <option value="Alta">Alta</option>
                    <option value="Média">Média</option>
                    <option value="Baixa">Baixa</option>
                  </select>
                </Field>
                <Field label="Persona" required>
                  <select
                    value={form.persona}
                    onChange={e => setField('persona', e.target.value as Persona)}
                    className={inputClass}
                  >
                    <option value="ALL">ALL (todos)</option>
                    <option value="PUBLIC">PUBLIC</option>
                    <option value="GOVERNMENT">GOVERNMENT</option>
                    <option value="RESEARCHER">RESEARCHER</option>
                    <option value="BUSINESS">BUSINESS</option>
                    <option value="EDUCATION">EDUCATION</option>
                  </select>
                </Field>
                <Field label="Ordem de apresentação">
                  <input
                    type="number"
                    value={form.displayOrder}
                    onChange={e => { const v = parseInt(e.target.value, 10); setField('displayOrder', Number.isNaN(v) ? 0 : v); }}
                    className={inputClass}
                  />
                </Field>
                <div className="flex items-center gap-3">
                  <input
                    id="featuredOnHome"
                    type="checkbox"
                    checked={form.featuredOnHome}
                    onChange={e => setField('featuredOnHome', e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="featuredOnHome" className="text-sm text-gray-700 font-medium select-none">
                    Destacar na página inicial
                  </label>
                </div>
              </div>
            )}

            {/* ── Tab 6: Apresentação ── */}
            {activeTab === 6 && (
              <div className="flex flex-col gap-5">
                <h3 className="text-base font-semibold text-gray-800">Apresentação</h3>
                <Field label="Texto do badge" hint="Texto apresentado no canto do cartão">
                  <input
                    type="text"
                    value={form.badgeTexto}
                    onChange={e => setField('badgeTexto', e.target.value)}
                    className={inputClass}
                    placeholder="Ex: Plataforma"
                  />
                </Field>
                <Field label="URL da imagem" hint="Se vazio, será gerado automaticamente">
                  <input
                    type="url"
                    value={form.imagemUrl}
                    onChange={e => setField('imagemUrl', e.target.value)}
                    className={inputClass}
                    placeholder="https://..."
                  />
                </Field>
                <Field label="Texto alternativo da imagem" hint="Para acessibilidade (alt text)">
                  <input
                    type="text"
                    value={form.textoAlternativoImagem}
                    onChange={e => setField('textoAlternativoImagem', e.target.value)}
                    className={inputClass}
                    placeholder="Descrição da imagem"
                  />
                </Field>
              </div>
            )}

          </div>
        </div>

        {/* ── RIGHT: live preview sidebar ── */}
        <div className="w-80 xl:w-96 flex-shrink-0 bg-gray-900 overflow-y-auto p-5 flex flex-col gap-4">
          <div>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Pré-visualização
            </h4>
            <CatalogResultCard entry={previewEntry} compact={false} />
          </div>
          <div className="mt-2 bg-gray-800 rounded-lg p-3">
            <p className="text-xs text-gray-400 font-semibold mb-1">Compact</p>
            <CatalogResultCard entry={previewEntry} compact={true} />
          </div>
        </div>
      </div>

      {/* ── Footer action bar ── */}
      <div className="flex-shrink-0 border-t border-gray-200 bg-white px-6 py-3">
        {saveError && (
          <div className="mb-2 bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg">
            {saveError}
          </div>
        )}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {/* Navigation */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab(t => Math.max(1, t - 1))}
              disabled={activeTab === 1}
              className="px-3 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              ← Anterior
            </button>
            <span className="text-xs text-gray-400">
              {activeTab} / {TABS.length}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab(t => Math.min(TABS.length, t + 1))}
              disabled={activeTab === TABS.length}
              className="px-3 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Seguinte →
            </button>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={saving || !form.titulo}
              className="px-4 py-2 text-sm text-yellow-800 bg-yellow-50 border border-yellow-200 rounded-lg hover:bg-yellow-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? 'A guardar...' : 'Guardar rascunho'}
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={saving || !form.titulo}
              className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {saving ? 'A guardar...' : 'Guardar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
