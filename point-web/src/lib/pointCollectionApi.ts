export interface PointItem {
  id: string
  title: string
  description?: string
  wmsUrl?: string
  externalUrl?: string
  bbox?: [number, number, number, number]
  topicCats?: string[]
}

export async function searchPointItems(
  apiBaseUrl: string,
  query: string,
  limit = 20
): Promise<PointItem[]> {
  if (!query || query.trim().length < 2) return [];
  try {
    const res = await fetch(
      `${apiBaseUrl}/api/mapa/search?q=${encodeURIComponent(query)}&limit=${limit}`
    );
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}
