import { config } from '../config.js';
import { cache } from '../utils/cache.js';
import { runMany } from '../db/helpers.js';

// FIRMS rate limiting: 5000 transactions per 10-minute window
const FIRMS_WINDOW_MS = 10 * 60 * 1000;
const FIRMS_MAX_REQUESTS = 5000;
let firmsRequestLog: number[] = [];

function canMakeFirmsRequest(): boolean {
  const now = Date.now();
  firmsRequestLog = firmsRequestLog.filter(t => now - t < FIRMS_WINDOW_MS);
  return firmsRequestLog.length < FIRMS_MAX_REQUESTS;
}

function logFirmsRequest(): void {
  firmsRequestLog.push(Date.now());
}

export interface FireHotspot {
  latitude: number;
  longitude: number;
  brightness: number;
  confidence: string;
  satellite: string;
  instrument: string;
  acqDate: string;
  acqTime: string;
  frp: number;
}

export async function fetchFIRMSData(): Promise<FireHotspot[]> {
  if (!config.firms.mapKey) {
    console.warn('[FIRMS] No MAP_KEY configured, skipping');
    return [];
  }

  const cacheKey = 'firms_data';
  const cached = cache.get<FireHotspot[]>(cacheKey);
  if (cached) return cached;

  try {
    if (!canMakeFirmsRequest()) {
      console.warn('[FIRMS] Rate limit approaching (5000/10min), skipping fetch');
      return cache.get<FireHotspot[]>('firms_data') || [];
    }
    logFirmsRequest();

    const url = `${config.firms.baseUrl}/${config.firms.mapKey}/VIIRS_SNPP_NRT/world/1`;
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });

    if (!response.ok) {
      console.warn(`[FIRMS] API returned ${response.status}`);
      return [];
    }

    const csvText = await response.text();
    const lines = csvText.trim().split('\n');

    if (lines.length < 2) return [];

    const headers = lines[0].split(',');
    const latIdx = headers.indexOf('latitude');
    const lonIdx = headers.indexOf('longitude');
    const brightIdx = headers.indexOf('bright_ti4');
    const confIdx = headers.indexOf('confidence');
    const satIdx = headers.indexOf('satellite');
    const instrIdx = headers.indexOf('instrument');
    const dateIdx = headers.indexOf('acq_date');
    const timeIdx = headers.indexOf('acq_time');
    const frpIdx = headers.indexOf('frp');

    const hotspots: FireHotspot[] = [];
    const dbParams: unknown[][] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',');
      if (cols.length < headers.length) continue;

      const hotspot: FireHotspot = {
        latitude: parseFloat(cols[latIdx]),
        longitude: parseFloat(cols[lonIdx]),
        brightness: parseFloat(cols[brightIdx]) || 0,
        confidence: cols[confIdx] || 'unknown',
        satellite: cols[satIdx] || '',
        instrument: cols[instrIdx] || '',
        acqDate: cols[dateIdx] || '',
        acqTime: cols[timeIdx] || '',
        frp: parseFloat(cols[frpIdx]) || 0,
      };

      if (!isNaN(hotspot.latitude) && !isNaN(hotspot.longitude)) {
        hotspots.push(hotspot);
        dbParams.push([
          hotspot.latitude, hotspot.longitude, hotspot.brightness,
          hotspot.confidence, hotspot.satellite, hotspot.instrument,
          hotspot.acqDate, hotspot.acqTime, hotspot.frp,
        ]);
      }
    }

    runMany(
      `INSERT OR IGNORE INTO fire_hotspots (latitude, longitude, brightness, confidence, satellite, instrument, acq_date, acq_time, frp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      dbParams,
    );

    cache.set(cacheKey, hotspots, config.firms.refreshInterval);
    console.log(`[FIRMS] Fetched ${hotspots.length} fire hotspots`);
    return hotspots;
  } catch (error) {
    console.error('[FIRMS] Fetch error:', error);
    return [];
  }
}
