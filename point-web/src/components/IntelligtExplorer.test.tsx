/**
 * @vitest-environment happy-dom
 *
 * Unit tests for IntelligtExplorer display helpers and result rendering.
 *
 * The component uses next-intl (useTranslations), runtime config, and
 * municipalities JSON — all mocked so tests focus on pure rendering logic.
 */

import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntelligtExplorer } from './IntelligtExplorer';
import type { JsonData } from './IntelligtExplorer';

/* ── Mocks ──────────────────────────────────────────────────────── */

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/lib/runtimeConfig', () => ({
  loadRuntimeConfig: vi.fn().mockResolvedValue({ apiBaseUrl: 'http://localhost' }),
}));

vi.mock('@/data/municipalities.json', () => ({
  default: ['Alfândega da Fé', 'Alijó', 'Alcochete', 'Lisboa', 'Odemira', 'Porto', 'Évora'],
}));

/* ── Types ──────────────────────────────────────────────────────── */

interface TestPayload {
  jsonData: JsonData;
  hasPdf: boolean;
}

/* ── Helpers ────────────────────────────────────────────────────── */

/** Build a minimal JsonData payload for the "Obter referência no PDM" flow. */
function refPdmPayload(overrides: Partial<JsonData> = {}): TestPayload {
  return {
    jsonData: {
      municipio: 'Alfândega da Fé',
      pesquisaOrientada: {
        primeiraComponenteQuestao: 'Obter referência no PDM',
        segundaComponenteQuestao: 'empreendimentos turísticos',
        bookmarks: ['CAPÍTULO II - 15', 'CAPÍTULO III - 42'],
        conteudo: [
          'Parágrafo um|Parágrafo dois|Parágrafo três|Parágrafo quatro|Parágrafo cinco',
        ],
        simplificacao: ['Resumo simplificado do conteúdo.'],
        sinonimos: ['.'],
        conceitosAssociados: ['.'],
      },
      crus: {
        designacaoPlano: '',
        bookmarks: [],
        conteudo: [],
        simplificacao: [],
        sinonimos: ['.'],
        conceitosAssociados: ['.'],
      },
      srup: {
        designacaoServidao: '',
        tipologia: '',
        bookmarks: [],
        conteudo: [],
        simplificacao: [],
        sinonimos: ['.'],
        conceitosAssociados: ['.'],
      },
      limitesIgt: {
        designacaoIgt: '',
        bookmarks: [],
        conteudo: [],
        simplificacao: [],
        sinonimos: ['.'],
        conceitosAssociados: ['.'],
      },
      refinamento: {
        area: ' ',
        categoria: [],
        subcategoria: [],
        servidao: [],
        outrosRegimes: [],
      },
      ...overrides,
    },
    hasPdf: false,
  };
}

/**
 * Fill the form and submit it.
 *
 * Uses userEvent.selectOptions for the <select> because fireEvent.change
 * does not trigger React's onChange handler in happy-dom.
 */
async function fillAndSubmit(payload: TestPayload) {
  const user = userEvent.setup();

  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    text: () => Promise.resolve(JSON.stringify(payload)),
  });

  render(<IntelligtExplorer />);

  // 1. Municipality — type in the search box, then click the dropdown option
  const muniInputs = screen.getAllByPlaceholderText('municipioPlaceholder');
  const muniInput = muniInputs[0];
  await user.click(muniInput);
  await user.type(muniInput, 'Alfândega da Fé');

  // Wait for the dropdown to appear and click the option
  const option = await screen.findByText('Alfândega da Fé');
  await user.click(option);

  // 2. Primeira componente — use userEvent.selectOptions (triggers React onChange)
  const select = screen.getByRole('combobox');
  await user.selectOptions(select, 'Obter referência no PDM');

  // 3. Keyword input appears after selecting "Obter referência no PDM"
  const keywordInput = await screen.findByPlaceholderText('keywordPlaceholder');
  await user.type(keywordInput, 'empreendimentos turísticos');

  // 4. Submit
  const submitBtn = screen.getByRole('button', { name: 'submit' });
  await user.click(submitBtn);

  // 5. Wait for result to appear
  await screen.findByText('resultTitle');
}

/**
 * Fill the form with "Obter PDM consolidado" and submit.
 * This flow requires a date instead of a keyword.
 */
async function fillAndSubmitPdm(payload: TestPayload) {
  const user = userEvent.setup();

  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    text: () => Promise.resolve(JSON.stringify(payload)),
  });

  render(<IntelligtExplorer />);

  // 1. Municipality
  const muniInputs = screen.getAllByPlaceholderText('municipioPlaceholder');
  const muniInput = muniInputs[0];
  await user.click(muniInput);
  await user.type(muniInput, 'Alfândega da Fé');
  const option = await screen.findByText('Alfândega da Fé');
  await user.click(option);

  // 2. Primeira componente — "Obter PDM consolidado"
  const select = screen.getByRole('combobox');
  await user.selectOptions(select, 'Obter PDM consolidado');

  // 3. Date input appears (required for PDM consolidado)
  const dateInput = await screen.findByLabelText(/date/);
  // Set a specific date
  await user.clear(dateInput);
  await user.type(dateInput, '2024-01-01');

  // 4. Submit
  const submitBtn = screen.getByRole('button', { name: 'submit' });
  await user.click(submitBtn);

  // 5. Wait for result
  await screen.findByText('resultTitle');
}

/* ── Tests ──────────────────────────────────────────────────────── */

describe('IntelligtExplorer — result rendering', () => {
  // Ensure clean DOM between tests
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders pesquisaOrientada bookmarks as a list', async () => {
    await fillAndSubmit(refPdmPayload());

    expect(screen.getByText('bookmarks:')).toBeTruthy();
    expect(screen.getByText('CAPÍTULO II - 15')).toBeTruthy();
    expect(screen.getByText('CAPÍTULO III - 42')).toBeTruthy();
  });

  it('renders conteudo with collapse/expand toggle', async () => {
    await fillAndSubmit(refPdmPayload());

    // First 3 paragraphs visible
    expect(screen.getByText('Parágrafo um')).toBeTruthy();
    expect(screen.getByText('Parágrafo dois')).toBeTruthy();
    expect(screen.getByText('Parágrafo três')).toBeTruthy();

    // Paragraphs 4 and 5 hidden initially
    expect(screen.queryByText('Parágrafo quatro')).toBeNull();
    expect(screen.queryByText('Parágrafo cinco')).toBeNull();

    // Toggle shows count
    const toggle = screen.getByText(/Mostrar mais/);
    expect(toggle).toBeTruthy();

    // Expand
    fireEvent.click(toggle);
    expect(screen.getByText('Parágrafo quatro')).toBeTruthy();
    expect(screen.getByText('Parágrafo cinco')).toBeTruthy();
  });

  it('hides placeholder "." synonyms', async () => {
    await fillAndSubmit(refPdmPayload());
    expect(screen.queryByText('synonyms:')).toBeNull();
  });

  it('hides placeholder "." related concepts', async () => {
    await fillAndSubmit(refPdmPayload());
    expect(screen.queryByText('relatedConcepts:')).toBeNull();
  });

  it('renders real synonyms when present', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.pesquisaOrientada!.sinonimos = ['sinónimo A', 'sinónimo B'];
    await fillAndSubmit(payload);

    expect(screen.getByText('synonyms:')).toBeTruthy();
    expect(screen.getByText('sinónimo A')).toBeTruthy();
    expect(screen.getByText('sinónimo B')).toBeTruthy();
  });

  it('renders real related concepts when present', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.pesquisaOrientada!.conceitosAssociados = ['conceito X', 'conceito Y'];
    await fillAndSubmit(payload);

    expect(screen.getByText('relatedConcepts:')).toBeTruthy();
    expect(screen.getByText('conceito X')).toBeTruthy();
    expect(screen.getByText('conceito Y')).toBeTruthy();
  });

  it('renders CRUS section when crus data is present (PDM consolidado only)', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.crus = {
      designacaoPlano: 'Plano Diretor Municipal de Alfândega da Fé',
      bookmarks: ['CAPÍTULO I - 10'],
      conteudo: ['Conteúdo CRUS'],
      simplificacao: ['Simplificação CRUS'],
      sinonimos: ['crus synonym'],
      conceitosAssociados: ['crus concept'],
    };
    await fillAndSubmitPdm(payload);

    expect(screen.getByText('crusSection')).toBeTruthy();
    expect(screen.getByText('Plano Diretor Municipal de Alfândega da Fé')).toBeTruthy();
    expect(screen.getByText('CAPÍTULO I - 10')).toBeTruthy();
    expect(screen.getByText('Conteúdo CRUS')).toBeTruthy();
    expect(screen.getByText('Simplificação CRUS')).toBeTruthy();
    expect(screen.getByText('crus synonym')).toBeTruthy();
    expect(screen.getByText('crus concept')).toBeTruthy();
  });

  it('hides CRUS section for "Obter referência no PDM" even when data is present', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.crus = {
      designacaoPlano: 'Plano Diretor Municipal de Alfândega da Fé',
      bookmarks: ['CAPÍTULO I - 10'],
      conteudo: ['Conteúdo CRUS'],
      simplificacao: ['Simplificação CRUS'],
      sinonimos: ['crus synonym'],
      conceitosAssociados: ['crus concept'],
    };
    await fillAndSubmit(payload);

    expect(screen.queryByText('crusSection')).toBeNull();
  });

  it('renders SRUP section when srup data is present', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.srup = {
      designacaoServidao: 'Servidão Rodoviária',
      tipologia: 'Rodoviária',
      bookmarks: ['SECÇÃO II - 5'],
      conteudo: ['Conteúdo SRUP parte 1|Conteúdo SRUP parte 2'],
      simplificacao: ['Simplificação SRUP'],
      sinonimos: ['srup synonym'],
      conceitosAssociados: ['srup concept'],
    };
    await fillAndSubmit(payload);

    expect(screen.getByText('srupSection')).toBeTruthy();
    expect(screen.getByText('Servidão Rodoviária')).toBeTruthy();
    expect(screen.getByText('Rodoviária')).toBeTruthy();
    expect(screen.getByText('SECÇÃO II - 5')).toBeTruthy();
    expect(screen.getByText('Conteúdo SRUP parte 1')).toBeTruthy();
    expect(screen.getByText('Conteúdo SRUP parte 2')).toBeTruthy();
    expect(screen.getByText('Simplificação SRUP')).toBeTruthy();
    expect(screen.getByText('srup synonym')).toBeTruthy();
    expect(screen.getByText('srup concept')).toBeTruthy();
  });

  it('renders LIMITES_IGT section when limitesIgt data is present', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.limitesIgt = {
      designacaoIgt: 'REN — Reserva Ecológica Nacional',
      bookmarks: ['ANEXO I - 3'],
      conteudo: ['Conteúdo LIMITES IGT'],
      simplificacao: ['Simplificação LIMITES'],
      sinonimos: ['limites synonym'],
      conceitosAssociados: ['limites concept'],
    };
    await fillAndSubmit(payload);

    expect(screen.getByText('limitesIgtSection')).toBeTruthy();
    expect(screen.getByText('REN — Reserva Ecológica Nacional')).toBeTruthy();
    expect(screen.getByText('ANEXO I - 3')).toBeTruthy();
    expect(screen.getByText('Conteúdo LIMITES IGT')).toBeTruthy();
    expect(screen.getByText('Simplificação LIMITES')).toBeTruthy();
    expect(screen.getByText('limites synonym')).toBeTruthy();
    expect(screen.getByText('limites concept')).toBeTruthy();
  });

  it('renders refinamento area as a string (not a list) (PDM consolidado only)', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.refinamento = {
      area: 'Área Metropolitana de Lisboa',
      categoria: ['Categoria A', 'Categoria B'],
      subcategoria: [],
      servidao: [],
      outrosRegimes: [],
    };
    await fillAndSubmitPdm(payload);

    expect(screen.getByText('refinement')).toBeTruthy();
    // area renders as a single string paragraph
    expect(screen.getByText('Área Metropolitana de Lisboa')).toBeTruthy();
    // categories render as list items
    expect(screen.getByText('Categoria A')).toBeTruthy();
    expect(screen.getByText('Categoria B')).toBeTruthy();
  });

  it('hides refinamento for "Obter referência no PDM" even when data is present', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.refinamento = {
      area: 'Área Metropolitana de Lisboa',
      categoria: ['Categoria A'],
      subcategoria: [],
      servidao: [],
      outrosRegimes: [],
    };
    await fillAndSubmit(payload);

    expect(screen.queryByText('refinement')).toBeNull();
  });

  it('does not render refinamento area when it is blank (PDM consolidado only)', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.refinamento = {
      area: '   ',
      categoria: [],
      subcategoria: [],
      servidao: [],
      outrosRegimes: [],
    };
    await fillAndSubmitPdm(payload);

    // area label should not appear for blank area
    expect(screen.queryByText('areas:')).toBeNull();
  });

  it('renders top-level simplificacao with AI disclaimer', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.simplificacao = ['Resumo gerado por IA.'];
    payload.jsonData!.mensagem = 'Gerado com auxílio de IA';
    await fillAndSubmit(payload);

    expect(screen.getByText('simplification')).toBeTruthy();
    expect(screen.getByText('Resumo gerado por IA.')).toBeTruthy();
    expect(screen.getByText('Gerado com auxílio de IA')).toBeTruthy();
    expect(screen.getByText('aiMessage')).toBeTruthy();
  });

  it('shows error state when fetch fails', async () => {
    const user = userEvent.setup();
    global.fetch = vi.fn().mockRejectedValue(new Error('Network failure'));

    render(<IntelligtExplorer />);

    // Fill required fields
    const muniInputs = screen.getAllByPlaceholderText('municipioPlaceholder');
    await user.click(muniInputs[0]);
    await user.type(muniInputs[0], 'Alfândega da Fé');
    const option = await screen.findByText('Alfândega da Fé');
    await user.click(option);

    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'Obter referência no PDM');

    const submitBtn = screen.getByRole('button', { name: 'submit' });
    await user.click(submitBtn);

    await screen.findByText('errorTitle');
    expect(screen.getByText('Network failure')).toBeTruthy();
  });

  it('shows noResults when jsonData has no pesquisaOrientada and no PDF', async () => {
    const user = userEvent.setup();
    const payload = { jsonData: { municipio: 'Alfândega da Fé' }, hasPdf: false };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify(payload)),
    });

    render(<IntelligtExplorer />);

    const muniInputs = screen.getAllByPlaceholderText('municipioPlaceholder');
    await user.click(muniInputs[0]);
    await user.type(muniInputs[0], 'Alfândega da Fé');
    const option = await screen.findByText('Alfândega da Fé');
    await user.click(option);

    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'Obter referência no PDM');

    const submitBtn = screen.getByRole('button', { name: 'submit' });
    await user.click(submitBtn);

    await screen.findByText('noResults');
  });

  it('shows noResults when all sections (crus, srup, limitesIgt, pesquisaOrientada) are missing', async () => {
    const user = userEvent.setup();
    const payload = { jsonData: { municipio: 'Alfândega da Fé' }, hasPdf: false };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify(payload)),
    });

    render(<IntelligtExplorer />);

    const muniInputs = screen.getAllByPlaceholderText('municipioPlaceholder');
    await user.click(muniInputs[0]);
    await user.type(muniInputs[0], 'Alfândega da Fé');
    const option = await screen.findByText('Alfândega da Fé');
    await user.click(option);

    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'Obter referência no PDM');

    const submitBtn = screen.getByRole('button', { name: 'submit' });
    await user.click(submitBtn);

    await screen.findByText('noResults');
  });

  it('does NOT show noResults when crus is present even without pesquisaOrientada (PDM consolidado only)', async () => {
    const user = userEvent.setup();
    const payload = {
      jsonData: {
        municipio: 'Alfândega da Fé',
        crus: { designacaoPlano: 'PDM Alfândega da Fé', bookmarks: [], conteudo: [], simplificacao: [], sinonimos: [], conceitosAssociados: [] },
      },
      hasPdf: false,
    };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify(payload)),
    });

    render(<IntelligtExplorer />);

    const muniInputs = screen.getAllByPlaceholderText('municipioPlaceholder');
    await user.click(muniInputs[0]);
    await user.type(muniInputs[0], 'Alfândega da Fé');
    const option = await screen.findByText('Alfândega da Fé');
    await user.click(option);

    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'Obter PDM consolidado');

    // Date input appears (required for PDM consolidado)
    const dateInput = await screen.findByLabelText(/date/);
    await user.clear(dateInput);
    await user.type(dateInput, '2024-01-01');

    const submitBtn = screen.getByRole('button', { name: 'submit' });
    await user.click(submitBtn);

    await screen.findByText('resultTitle');
    expect(screen.getByText('crusSection')).toBeTruthy();
    expect(screen.queryByText('noResults')).toBeNull();
  });

  it('renders segundaComponenteQuestao as a string', async () => {
    await fillAndSubmit(refPdmPayload());
    // The default payload has segundaComponenteQuestao as a string
    expect(screen.getByText('secondComponent:')).toBeTruthy();
    expect(screen.getByText('empreendimentos turísticos')).toBeTruthy();
  });

  it('renders segundaComponenteQuestao as an array (joined with comma)', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.pesquisaOrientada!.segundaComponenteQuestao = ['empreendimentos turisticos'];
    await fillAndSubmit(payload);

    expect(screen.getByText('secondComponent:')).toBeTruthy();
    expect(screen.getByText('empreendimentos turisticos')).toBeTruthy();
  });

  it('renders pesquisaOrientada simplificacao when present', async () => {
    const payload = refPdmPayload();
    payload.jsonData!.pesquisaOrientada!.simplificacao = ['Resumo IA do conteúdo PDM.'];
    await fillAndSubmit(payload);

    expect(screen.getByText('simplification:')).toBeTruthy();
    expect(screen.getByText('Resumo IA do conteúdo PDM.')).toBeTruthy();
  });

  it('sends accented municipality name with diacritics preserved in API request', async () => {
    const user = userEvent.setup();
    const payload = refPdmPayload();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify(payload)),
    });

    render(<IntelligtExplorer />);

    // Type an accented municipality name
    const muniInputs = screen.getAllByPlaceholderText('municipioPlaceholder');
    await user.click(muniInputs[0]);
    await user.type(muniInputs[0], 'Alfândega da Fé');

    // Select from dropdown
    const option = await screen.findByText('Alfândega da Fé');
    await user.click(option);

    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'Obter referência no PDM');

    const submitBtn = screen.getByRole('button', { name: 'submit' });
    await user.click(submitBtn);

    // Verify the fetch was called with the accented municipality name intact
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const fetchCall = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const fetchUrl = fetchCall[0] as string;
    const fetchOptions = fetchCall[1] as { body?: string; method?: string };
    const body = JSON.parse(fetchOptions.body || '{}');
    expect(body.municipio).toBe('Alfândega da Fé');
  });
});
