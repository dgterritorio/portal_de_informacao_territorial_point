import { describe, it, expect, vi, beforeEach } from 'vitest';
import { searchPointItems } from './pointCollectionApi';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('searchPointItems', () => {
  beforeEach(() => { mockFetch.mockReset(); });

  it('returns empty array without calling fetch for query shorter than 2 chars', async () => {
    const result = await searchPointItems('http://api', 'a');
    expect(result).toEqual([]);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('returns empty array without calling fetch for empty query', async () => {
    const result = await searchPointItems('http://api', '');
    expect(result).toEqual([]);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('fetches from /api/mapa/search with default limit 20', async () => {
    const mockItems = [{
      id: 'uuid1', title: 'Carta Administrativa',
      wmsUrl: 'https://wms.pt?service=WMS',
      topicCats: ['boundaries']
    }];
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockItems) });

    const result = await searchPointItems('http://api', 'carta');

    expect(result).toEqual(mockItems);
    expect(mockFetch).toHaveBeenCalledWith('http://api/api/mapa/search?q=carta&limit=20');
  });

  it('returns empty array when response is not ok', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false });
    expect(await searchPointItems('http://api', 'carta')).toEqual([]);
  });

  it('returns empty array on network error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));
    expect(await searchPointItems('http://api', 'carta')).toEqual([]);
  });

  it('URL-encodes spaces in the query', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([]) });
    await searchPointItems('http://api', 'carta administrativa');
    expect(mockFetch).toHaveBeenCalledWith(
      'http://api/api/mapa/search?q=carta%20administrativa&limit=20'
    );
  });

  it('respects a custom limit', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([]) });
    await searchPointItems('http://api', 'test', 5);
    expect(mockFetch).toHaveBeenCalledWith('http://api/api/mapa/search?q=test&limit=5');
  });

  it('passes topicCats through from the API response', async () => {
    const mockItems = [{ id: '1', title: 'Test', topicCats: ['environment', 'location'] }];
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockItems) });
    const result = await searchPointItems('http://api', 'test');
    expect(result[0].topicCats).toEqual(['environment', 'location']);
  });
});
