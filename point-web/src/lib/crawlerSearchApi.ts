/**
 * Client-side helpers for the crawler semantic search and RAG ask endpoints.
 *
 * Both functions call local Next.js proxy routes which forward requests to the
 * internal crawler service with the X-Internal-Key header — the key never
 * reaches the browser.
 */

export interface CrawlerSearchResult {
  url: string;
  title: string | null;
  chunk: string;
  score: number;
  is_external: boolean;
}

export interface AskCrawlerResponse {
  question: string;
  answer: string;
  sources: CrawlerSearchResult[];
}

export interface HistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

const _FALLBACK_ANSWER =
  'Não foi possível obter uma resposta neste momento. Por favor tente novamente.';

/**
 * Semantic search over crawled website content.
 * @param query - Natural language search query (min 2 chars)
 * @param k     - Max number of results to return (default 5)
 * @returns     Array of matching page chunks, empty on error
 */
export const searchCrawler = async (
  query: string,
  k = 5,
): Promise<CrawlerSearchResult[]> => {
  try {
    const params = new URLSearchParams({ q: query, k: String(k) });
    const res = await fetch(`/api/intelligence?${params}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error('[crawlerSearchApi] search error:', err);
    return [];
  }
};

/**
 * RAG ask: retrieve top-k chunks and generate an answer via the remote LLM.
 * @param question - Natural language question (min 2 chars)
 * @param k        - Number of context chunks to retrieve (default 20)
 * @returns        { question, answer, sources[] } or a fallback on error
 */
export const askCrawler = async (
  question: string,
  k = 150,
  history: HistoryMessage[] = [],
): Promise<AskCrawlerResponse> => {
  try {
    const res = await fetch('/api/intelligence/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, k, history }),
    });
    if (!res.ok) return { question, answer: _FALLBACK_ANSWER, sources: [] };
    const data = await res.json();
    return {
      question: data.question ?? question,
      answer: data.answer ?? _FALLBACK_ANSWER,
      sources: Array.isArray(data.sources) ? data.sources : [],
    };
  } catch (err) {
    console.error('[crawlerSearchApi] ask error:', err);
    return { question, answer: _FALLBACK_ANSWER, sources: [] };
  }
};

