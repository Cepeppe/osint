import { config } from '../config.js';
import { cache } from '../utils/cache.js';
import { runMany, queryAll, queryOne } from '../db/helpers.js';
import * as satellite from 'satellite.js';

export interface SatellitePosition {
  noradId: number;
  name: string;
  category: string;
  country: string;
  latitude: number;
  longitude: number;
  altitude: number;
  velocity: number;
}

interface GPData {
  OBJECT_NAME: string;
  OBJECT_ID: string;
  NORAD_CAT_ID: number;
  OBJECT_TYPE: string;
  TLE_LINE1: string;
  TLE_LINE2: string;
  COUNTRY_CODE?: string;
}

// Alternative TLE API (free, no key)
const ALT_TLE_API = 'https://tle.ivanstanojevic.me/api/tle/';

const CATEGORIES: Record<string, string> = {
  'military': 'military',
  'gps-ops': 'navigation',
  'glo-ops': 'navigation',
  'galileo': 'navigation',
  'beidou': 'navigation',
  'resource': 'earth-obs',
  'stations': 'station',
  'active': 'other',
};

// Well-known satellite NORAD IDs by category
const KNOWN_SATS: Record<string, Array<{ id: number; name: string; category: string; country: string }>> = {
  stations: [
    { id: 25544, name: 'ISS (ZARYA)', category: 'station', country: 'ISS' },
    { id: 48274, name: 'CSS (TIANHE)', category: 'station', country: 'CN' },
  ],
  navigation: [
    { id: 28874, name: 'GPS BIIR-13', category: 'navigation', country: 'US' },
    { id: 32260, name: 'GPS BIIR-20', category: 'navigation', country: 'US' },
    { id: 40730, name: 'GPS BIIF-11', category: 'navigation', country: 'US' },
    { id: 43873, name: 'GPS III-1', category: 'navigation', country: 'US' },
    { id: 29672, name: 'GLONASS 731', category: 'navigation', country: 'RU' },
    { id: 40001, name: 'GALILEO-FM1', category: 'navigation', country: 'EU' },
  ],
  military: [
    { id: 40210, name: 'USA 245 (NROL-33)', category: 'military', country: 'US' },
    { id: 41334, name: 'USA 264', category: 'military', country: 'US' },
    { id: 37348, name: 'USA 229', category: 'military', country: 'US' },
    { id: 43563, name: 'USA 282', category: 'military', country: 'US' },
    { id: 39232, name: 'YAOGAN 18', category: 'military', country: 'CN' },
    { id: 44333, name: 'COSMOS 2535', category: 'military', country: 'RU' },
  ],
  'earth-obs': [
    { id: 27424, name: 'AQUA', category: 'earth-obs', country: 'US' },
    { id: 25994, name: 'TERRA', category: 'earth-obs', country: 'US' },
    { id: 39084, name: 'LANDSAT 8', category: 'earth-obs', country: 'US' },
    { id: 40697, name: 'SENTINEL-2A', category: 'earth-obs', country: 'EU' },
  ],
  comms: [
    { id: 44238, name: 'STARLINK-24', category: 'comms', country: 'US' },
    { id: 24793, name: 'IRIDIUM 4', category: 'comms', country: 'US' },
  ],
};

function classifySatellite(name: string): string {
  const n = name.toUpperCase();
  // Military
  if (/^USA[ -]\d/.test(n) || n.includes('NROL') || n.includes('COSMOS') ||
      n.includes('YAOGAN') || n.includes('MUOS') || n.includes('WGS') ||
      n.includes('SBIRS') || n.includes('DSP') || n.includes('MILSTAR') ||
      n.includes('AEHF') || n.includes('NOSS') || n.includes('LACROSSE') ||
      n.includes('MISTY') || n.includes('TRUMPET') || n.includes('MENTOR') ||
      n.includes('GSSAP')) {
    return 'military';
  }
  // Navigation
  if (n.includes('GPS') || n.includes('GLONASS') || n.includes('GALILEO') ||
      n.includes('BEIDOU') || n.includes('NAVSTAR') || n.includes('IRNSS') ||
      n.includes('QZSS')) {
    return 'navigation';
  }
  // Comms
  if (n.includes('STARLINK') || n.includes('IRIDIUM') || n.includes('INTELSAT') ||
      n.includes('SES') || n.includes('ONEWEB') || n.includes('INMARSAT') ||
      n.includes('ORBCOMM') || n.includes('GLOBALSTAR') || n.includes('TDRS') ||
      n.includes('VIASAT') || n.includes('EUTELSAT') || n.includes('ARABSAT') ||
      n.includes('ASTRA') || n.includes('DIRECTV') || n.includes('SIRIUS') ||
      n.includes('ECHOSTAR') || n.includes('HISPASAT') || n.includes('O3B') ||
      n.includes('KUIPER')) {
    return 'comms';
  }
  // Earth observation
  if (n.includes('SENTINEL') || n.includes('LANDSAT') || n.includes('TERRA') ||
      n.includes('AQUA') || n.includes('SUOMI') || n.includes('NOAA') ||
      n.includes('GOES') || n.includes('METEOSAT') || n.includes('HIMAWARI') ||
      n.includes('WORLDVIEW') || n.includes('PLEIADES') || n.includes('SPOT') ||
      n.includes('PLANET') || n.includes('DOVE') || n.includes('ICESAT') ||
      n.includes('CRYOSAT') || n.includes('JASON') || n.includes('RADARSAT') ||
      n.includes('COSMO-SKYMED') || n.includes('ENVISAT')) {
    return 'earth-obs';
  }
  // Stations
  if (n.includes('ISS') || n.includes('TIANHE') || n.includes('TIANGONG') ||
      n.includes('WENTIAN') || n.includes('MENGTIAN') || /^CSS\b/.test(n)) {
    return 'station';
  }
  return 'other';
}

export async function fetchTLEData(): Promise<void> {
  // Try CelesTrak first
  let celestrakWorked = false;
  const groups = ['military', 'gps-ops', 'glo-ops', 'galileo', 'beidou', 'resource', 'stations'];

  for (const group of groups) {
    try {
      const url = `${config.celestrak.baseUrl}?GROUP=${group}&FORMAT=json`;
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) });

      if (!response.ok) continue;

      const data = await response.json() as GPData[];
      const category = CATEGORIES[group] || 'other';

      const paramSets = data
        .filter(sat => sat.TLE_LINE1 && sat.TLE_LINE2)
        .map(sat => [
          sat.NORAD_CAT_ID, sat.OBJECT_NAME, sat.OBJECT_ID,
          category, sat.COUNTRY_CODE || '', sat.TLE_LINE1, sat.TLE_LINE2,
        ]);

      if (paramSets.length > 0) {
        runMany(
          `INSERT OR REPLACE INTO satellites (norad_id, name, intl_designator, category, country, tle_line1, tle_line2) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          paramSets,
        );
        console.log(`[CelesTrak] Loaded ${data.length} sats from "${group}"`);
        celestrakWorked = true;
      }
    } catch {
      // CelesTrak unreachable for this group
    }
  }

  // If CelesTrak failed, use alternative TLE API
  if (!celestrakWorked) {
    console.log('[CelesTrak] Primary source unreachable, using alternative TLE API...');
    await fetchFromAlternativeAPI();
  }

  // Always ensure critical stations (ISS, CSS/Tianhe) are present
  await ensureCriticalSatellites();
}

async function ensureCriticalSatellites(): Promise<void> {
  const critical = KNOWN_SATS.stations;
  for (const sat of critical) {
    const existing = queryOne(`SELECT norad_id FROM satellites WHERE norad_id = ? AND tle_line1 IS NOT NULL`, [sat.id]);
    if (existing) continue;
    try {
      const url = `${ALT_TLE_API}${sat.id}`;
      const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!response.ok) continue;
      const data = await response.json() as { satelliteId: number; name: string; line1: string; line2: string };
      if (data.line1 && data.line2) {
        runMany(
          `INSERT OR REPLACE INTO satellites (norad_id, name, intl_designator, category, country, tle_line1, tle_line2) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [[data.satelliteId, data.name, '', sat.category, sat.country, data.line1, data.line2]],
        );
        console.log(`[Satellites] Ensured critical sat: ${data.name} (${sat.id})`);
      }
    } catch { /* skip */ }
  }
}

async function fetchFromAlternativeAPI(): Promise<void> {
  try {
    // Fetch popular satellites in bulk
    for (const [category, sats] of Object.entries(KNOWN_SATS)) {
      for (const sat of sats) {
        try {
          const url = `${ALT_TLE_API}${sat.id}`;
          const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
          if (!response.ok) continue;

          const data = await response.json() as {
            satelliteId: number;
            name: string;
            line1: string;
            line2: string;
          };

          if (data.line1 && data.line2) {
            runMany(
              `INSERT OR REPLACE INTO satellites (norad_id, name, intl_designator, category, country, tle_line1, tle_line2) VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [[data.satelliteId, data.name, '', sat.category, sat.country, data.line1, data.line2]],
            );
          }
        } catch {
          // Skip individual failures
        }
      }
    }

    // Fetch multiple pages of satellites from the alt API
    let totalLoaded = 0;
    for (let page = 1; page <= 10; page++) {
      try {
        const url = `${ALT_TLE_API}?page=${page}&page-size=100&sort=popularity&sort-dir=desc`;
        const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
        if (!response.ok) break;

        const data = await response.json() as {
          member: Array<{
            satelliteId: number;
            name: string;
            line1: string;
            line2: string;
          }>;
          totalItems?: number;
        };

        if (!data.member || data.member.length === 0) break;

        const paramSets = data.member
          .filter(s => s.line1 && s.line2)
          .map(s => [s.satelliteId, s.name, '', classifySatellite(s.name), '', s.line1, s.line2]);

        if (paramSets.length > 0) {
          runMany(
            `INSERT OR REPLACE INTO satellites (norad_id, name, intl_designator, category, country, tle_line1, tle_line2) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            paramSets,
          );
          totalLoaded += paramSets.length;
        }

        // Stop if we got fewer than a full page
        if (data.member.length < 100) break;
      } catch {
        break;
      }
    }
    if (totalLoaded > 0) {
      console.log(`[Alt TLE] Loaded ${totalLoaded} satellites`);
    }
  } catch (err) {
    console.error('[Alt TLE] Fetch error:', err);
  }
}

export function propagateSatellites(limit: number = 1000): SatellitePosition[] {
  const cacheKey = 'satellite_positions';
  const cached = cache.get<SatellitePosition[]>(cacheKey);
  if (cached) return cached;

  // Prioritize stations (ISS, CSS) so they're always included regardless of limit
  const rows = queryAll(
    `SELECT norad_id, name, category, country, tle_line1, tle_line2 FROM satellites WHERE tle_line1 IS NOT NULL AND tle_line2 IS NOT NULL ORDER BY CASE WHEN category = 'station' THEN 0 WHEN category = 'military' THEN 1 ELSE 2 END LIMIT ?`,
    [limit],
  );

  const now = new Date();
  const positions: SatellitePosition[] = [];

  for (const row of rows) {
    try {
      const satrec = satellite.twoline2satrec(row.tle_line1 as string, row.tle_line2 as string);
      const posVel = satellite.propagate(satrec, now);

      if (!posVel.position || typeof posVel.position === 'boolean') continue;

      const gmst = satellite.gstime(now);
      const geo = satellite.eciToGeodetic(posVel.position, gmst);

      positions.push({
        noradId: row.norad_id as number,
        name: row.name as string,
        category: row.category as string,
        country: row.country as string,
        latitude: satellite.degreesLat(geo.latitude),
        longitude: satellite.degreesLong(geo.longitude),
        altitude: geo.height,
        velocity: posVel.velocity && typeof posVel.velocity !== 'boolean'
          ? Math.sqrt(posVel.velocity.x ** 2 + posVel.velocity.y ** 2 + posVel.velocity.z ** 2)
          : 0,
      });
    } catch {
      // Invalid TLE
    }
  }

  cache.set(cacheKey, positions, 4000);
  return positions;
}

export function computeGroundTrack(
  noradId: number,
  minutesAhead: number = 90,
): Array<{ lat: number; lon: number; time: string }> {
  const row = queryOne(
    `SELECT tle_line1, tle_line2 FROM satellites WHERE norad_id = ?`,
    [noradId],
  );

  if (!row) return [];

  try {
    const satrec = satellite.twoline2satrec(row.tle_line1 as string, row.tle_line2 as string);
    const track: Array<{ lat: number; lon: number; time: string }> = [];
    const now = Date.now();

    for (let m = 0; m <= minutesAhead; m += 1) {
      const time = new Date(now + m * 60000);
      const posVel = satellite.propagate(satrec, time);
      if (!posVel.position || typeof posVel.position === 'boolean') continue;

      const gmst = satellite.gstime(time);
      const geo = satellite.eciToGeodetic(posVel.position, gmst);

      track.push({
        lat: satellite.degreesLat(geo.latitude),
        lon: satellite.degreesLong(geo.longitude),
        time: time.toISOString(),
      });
    }

    return track;
  } catch {
    return [];
  }
}
