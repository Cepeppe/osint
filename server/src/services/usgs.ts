import { config } from '../config.js';
import { cache } from '../utils/cache.js';

export interface SeismicEvent {
  id: string;
  latitude: number;
  longitude: number;
  depth: number;
  magnitude: number;
  place: string;
  time: string;
  type: string;
  url: string;
  isUnusual: boolean; // flag for potential non-natural events
}

export async function fetchSeismicData(): Promise<SeismicEvent[]> {
  const cacheKey = 'usgs_seismic';
  const cached = cache.get<SeismicEvent[]>(cacheKey);
  if (cached) return cached;

  try {
    // Fetch significant earthquakes in the last 7 days
    const url = `${config.usgs.baseUrl}/summary/2.5_day.geojson`;
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });

    if (!response.ok) {
      console.warn(`[USGS] API returned ${response.status}`);
      return [];
    }

    const data = await response.json() as {
      features: Array<{
        id: string;
        properties: {
          mag: number;
          place: string;
          time: number;
          type: string;
          url: string;
        };
        geometry: {
          coordinates: [number, number, number];
        };
      }>;
    };

    const events: SeismicEvent[] = data.features.map(f => {
      const depth = f.geometry.coordinates[2];
      // Flag shallow events in non-seismic zones as potentially unusual
      // (very shallow depth < 1km and magnitude > 4 could indicate explosions/tests)
      const isUnusual = depth < 1 && f.properties.mag > 4;

      return {
        id: f.id,
        latitude: f.geometry.coordinates[1],
        longitude: f.geometry.coordinates[0],
        depth,
        magnitude: f.properties.mag,
        place: f.properties.place,
        time: new Date(f.properties.time).toISOString(),
        type: f.properties.type,
        url: f.properties.url,
        isUnusual,
      };
    });

    cache.set(cacheKey, events, config.usgs.refreshInterval);
    console.log(`[USGS] Fetched ${events.length} seismic events`);
    return events;
  } catch (error) {
    console.error('[USGS] Fetch error:', error);
    return [];
  }
}
