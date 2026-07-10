import { describe, it, expect, vi, beforeEach } from 'vitest';
import { searchCrawler, askCrawler } from './crawlerSearchApi';

// Mock global fetch
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('crawlerSearchApi', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  describe('searchCrawler', () => {
    it('should return search results on successful fetch', async () => {
      const mockResults = [
        { url: 'https://example.com/page1', title: 'Page 1', chunk: 'content 1', score: 0.95, is_external: false },
        { url: 'https://example.com/page2', title: 'Page 2', chunk: 'content 2', score: 0.85, is_external: true },
      ];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResults),
      });

      const results = await searchCrawler('cadastro', 5);

      expect(results).toHaveLength(2);
      expect(results[0].title).toBe('Page 1');
      expect(results[1].is_external).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith('/api/intelligence?q=cadastro&k=5');
    });

    it('should use default k=5 when not specified', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([]),
      });

      await searchCrawler('test');

      expect(mockFetch).toHaveBeenCalledWith('/api/intelligence?q=test&k=5');
    });

    it('should return empty array on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ error: 'Internal Server Error' }),
      });

      const results = await searchCrawler('test');
      expect(results).toEqual([]);
    });

    it('should return empty array on fetch error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const results = await searchCrawler('test');
      expect(results).toEqual([]);
    });

    it('should return empty array when response is not an array', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ error: 'not array' }),
      });

      const results = await searchCrawler('test');
      expect(results).toEqual([]);
    });

    it('should encode query parameters properly', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([]),
      });

      await searchCrawler('cadastro & terreno', 10);

      // URLSearchParams encodes spaces as + and & as %26
      expect(mockFetch).toHaveBeenCalledWith('/api/intelligence?q=cadastro+%26+terreno&k=10');
    });
  });

  describe('askCrawler', () => {
    it('should return answer with sources on successful fetch', async () => {
      const mockResponse = {
        question: 'What is cadastro?',
        answer: 'Cadastro is the land registry system.',
        sources: [
          { url: 'https://example.com', title: 'Cadastro Info', chunk: 'info', score: 0.9, is_external: false },
        ],
      };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await askCrawler('What is cadastro?');

      expect(result.question).toBe('What is cadastro?');
      expect(result.answer).toBe('Cadastro is the land registry system.');
      expect(result.sources).toHaveLength(1);
      expect(mockFetch).toHaveBeenCalledWith('/api/intelligence/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'What is cadastro?', k: 150, history: [] }),
      });
    });

    it('should use default k=150 when not specified', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          question: 'test',
          answer: 'answer',
          sources: [],
        }),
      });

      await askCrawler('test');

      const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(callBody.k).toBe(150);
    });

    it('should send history messages', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          question: 'follow up',
          answer: 'answer',
          sources: [],
        }),
      });

      const history = [
        { role: 'user' as const, content: 'first question' },
        { role: 'assistant' as const, content: 'first answer' },
      ];

      await askCrawler('follow up', 20, history);

      const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(callBody.history).toHaveLength(2);
      expect(callBody.history[0].role).toBe('user');
    });

    it('should return fallback answer on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      });

      const result = await askCrawler('test');
      expect(result.question).toBe('test');
      expect(result.answer).toContain('Não foi possível');
      expect(result.sources).toEqual([]);
    });

    it('should return fallback answer on fetch error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await askCrawler('test');
      expect(result.question).toBe('test');
      expect(result.answer).toContain('Não foi possível');
      expect(result.sources).toEqual([]);
    });

    it('should use fallback answer when response answer is null', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          question: 'test',
          answer: null,
          sources: [],
        }),
      });

      const result = await askCrawler('test');
      expect(result.answer).toContain('Não foi possível');
    });

    it('should use original question when response question is null', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          question: null,
          answer: 'some answer',
          sources: [],
        }),
      });

      const result = await askCrawler('my question');
      expect(result.question).toBe('my question');
    });

    it('should handle non-array sources gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          question: 'test',
          answer: 'answer',
          sources: 'not an array',
        }),
      });

      const result = await askCrawler('test');
      expect(result.sources).toEqual([]);
    });
  });
});