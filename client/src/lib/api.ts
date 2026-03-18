const BASE_URL = '/api/v1';

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`);
  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

export const api = {
  health: () => fetchJson<Record<string, unknown>>('/health'),

  conflicts: (params?: { days?: number; country?: string }) => {
    const search = new URLSearchParams();
    if (params?.days) search.set('days', String(params.days));
    if (params?.country) search.set('country', params.country);
    return fetchJson<{ events: unknown[]; count: number }>(`/conflicts?${search}`);
  },

  conflictZones: () =>
    fetchJson<{ zones: unknown[] }>('/conflicts/zones'),

  aircraft: (params?: { bbox?: string; militaryOnly?: boolean }) => {
    const search = new URLSearchParams();
    if (params?.bbox) search.set('bbox', params.bbox);
    if (params?.militaryOnly) search.set('military_only', 'true');
    return fetchJson<{ states: unknown[]; count: number; militaryCount: number }>(`/aircraft?${search}`);
  },

  satellites: (params?: { category?: string; limit?: number }) => {
    const search = new URLSearchParams();
    if (params?.category) search.set('category', params.category);
    if (params?.limit) search.set('limit', String(params.limit));
    return fetchJson<{ positions: unknown[]; count: number }>(`/satellites?${search}`);
  },

  satelliteTrack: (noradId: number, minutes?: number) =>
    fetchJson<{ points: Array<{ lat: number; lon: number; time: string }> }>(
      `/satellites/${noradId}/track${minutes ? `?minutes=${minutes}` : ''}`
    ),

  news: (params?: { source?: string; country?: string; q?: string; limit?: number }) => {
    const search = new URLSearchParams();
    if (params?.source) search.set('source', params.source);
    if (params?.country) search.set('country', params.country);
    if (params?.q) search.set('q', params.q);
    if (params?.limit) search.set('limit', String(params.limit));
    return fetchJson<{ articles: unknown[]; count: number }>(`/news?${search}`);
  },

  fires: (params?: { bbox?: string }) => {
    const search = new URLSearchParams();
    if (params?.bbox) search.set('bbox', params.bbox);
    return fetchJson<{ hotspots: unknown[]; count: number }>(`/fires?${search}`);
  },

  bases: (params?: { country?: string }) => {
    const search = new URLSearchParams();
    if (params?.country) search.set('country', params.country);
    return fetchJson<{ bases: unknown[]; count: number }>(`/bases?${search}`);
  },
};
