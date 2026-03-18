import { config } from '../config.js';
import { queryAll, runMany } from '../db/helpers.js';

// N2YO satellite categories of interest
// 18=Military, 30=Radar Calibration, 6=GPS, 22=Science, 0=Special Interest
const N2YO_CATEGORIES = [
  { id: 18, name: 'Military' },
  { id: 6, name: 'GPS Operational' },
  { id: 22, name: 'Space & Earth Science' },
  { id: 0, name: 'Special Interest' },
  { id: 30, name: 'Radar Calibration' },
  { id: 15, name: 'Earth Resources' },
  { id: 3, name: 'Weather' },
];

// Observer location (center of map for "above" queries)
const OBSERVER = { lat: 30, lng: 0, alt: 0 };

function classifyN2YOCategory(n2yoCategory: string, satName: string): string {
  const n = satName.toUpperCase();
  if (n2yoCategory === 'Military') return 'military';
  if (n2yoCategory === 'GPS Operational') return 'navigation';
  if (n2yoCategory === 'Weather') return 'earth-obs';
  if (n2yoCategory === 'Earth Resources') return 'earth-obs';
  if (n.includes('GPS') || n.includes('GLONASS') || n.includes('GALILEO') || n.includes('BEIDOU')) return 'navigation';
  if (/^USA[ -]\d/.test(n) || n.includes('COSMOS') || n.includes('YAOGAN')) return 'military';
  if (n.includes('STARLINK') || n.includes('IRIDIUM') || n.includes('ONEWEB')) return 'comms';
  return 'other';
}

export async function fetchN2YOSatellites(): Promise<void> {
  if (!config.n2yo.apiKey) {
    console.warn('[N2YO] No API key configured, skipping');
    return;
  }

  // Get existing NORAD IDs to avoid duplicates
  const existingRows = queryAll('SELECT norad_id FROM satellites', []);
  const existingIds = new Set(existingRows.map(r => r.norad_id as number));

  let totalNew = 0;

  for (const cat of N2YO_CATEGORIES) {
    try {
      // Query satellites above a wide area (90° radius = nearly global coverage)
      const url = `${config.n2yo.baseUrl}/above/${OBSERVER.lat}/${OBSERVER.lng}/${OBSERVER.alt}/90/${cat.id}/&apiKey=${config.n2yo.apiKey}`;
      const response = await fetch(url, { signal: AbortSignal.timeout(20000) });

      if (!response.ok) {
        console.warn(`[N2YO] Category ${cat.name} returned ${response.status}`);
        continue;
      }

      const data = await response.json() as {
        info: { category: string; satcount: number };
        above: Array<{
          satid: number;
          satname: string;
          intDesignator: string;
          launchDate: string;
          satlat: number;
          satlng: number;
          satalt: number;
        }>;
      };

      if (!data.above || data.above.length === 0) continue;

      // Filter out satellites already in DB (from CelesTrak)
      const newSats = data.above.filter(s => !existingIds.has(s.satid));

      if (newSats.length === 0) {
        console.log(`[N2YO] ${cat.name}: ${data.above.length} sats, all already in DB`);
        continue;
      }

      // N2YO doesn't provide TLEs in the "above" endpoint, but we can store
      // satellite info. We'll try to get TLEs for the most interesting ones.
      const paramSets = newSats.map(s => [
        s.satid,
        s.satname,
        s.intDesignator || '',
        classifyN2YOCategory(cat.name, s.satname),
        '',  // country not provided by N2YO above endpoint
        null, // no TLE from this endpoint
        null,
      ]);

      // For military and interesting sats, try to get TLEs individually
      const importantSats = newSats.filter(s =>
        cat.id === 18 || // military
        cat.id === 0 ||  // special interest
        s.satname.toUpperCase().includes('USA') ||
        s.satname.toUpperCase().includes('COSMOS')
      ).slice(0, 20); // limit API calls

      for (const sat of importantSats) {
        try {
          const tleUrl = `${config.n2yo.baseUrl}/tle/${sat.satid}&apiKey=${config.n2yo.apiKey}`;
          const tleResp = await fetch(tleUrl, { signal: AbortSignal.timeout(10000) });
          if (!tleResp.ok) continue;

          const tleData = await tleResp.json() as {
            info: { satid: number; satname: string };
            tle: string;
          };

          if (tleData.tle) {
            const lines = tleData.tle.split('\r\n').filter(Boolean);
            if (lines.length >= 2) {
              // Update the paramSet for this satellite with TLE data
              const idx = paramSets.findIndex(p => p[0] === sat.satid);
              if (idx >= 0) {
                paramSets[idx][5] = lines[0]; // tle_line1
                paramSets[idx][6] = lines[1]; // tle_line2
              }
            }
          }
        } catch {
          // Skip TLE fetch failure
        }
      }

      if (paramSets.length > 0) {
        runMany(
          `INSERT OR IGNORE INTO satellites (norad_id, name, intl_designator, category, country, tle_line1, tle_line2) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          paramSets,
        );
        totalNew += paramSets.length;
        // Track these IDs to avoid duplicates in subsequent categories
        newSats.forEach(s => existingIds.add(s.satid));
      }

      console.log(`[N2YO] ${cat.name}: ${newSats.length} new sats (${data.above.length} total)`);
    } catch (err) {
      console.warn(`[N2YO] Category ${cat.name} error:`, err);
    }
  }

  console.log(`[N2YO] Loaded ${totalNew} new satellites (deduplicated against existing DB)`);
}
