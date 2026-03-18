import { cache } from '../utils/cache.js';

export interface ShipState {
  mmsi: number;
  name: string;
  latitude: number;
  longitude: number;
  heading: number | null;
  speed: number | null;
  course: number | null;
  navStatus: number;
  shipType: number;
  destination: string;
  callSign: string;
  imo: number;
  isMilitary: boolean;
  shipCategory: string;
}

// AIS ship type code ranges
function classifyShipType(type: number): { category: string; isMilitary: boolean } {
  if (type === 35) return { category: 'military', isMilitary: true };
  if (type >= 30 && type <= 34) return { category: 'fishing', isMilitary: false };
  if (type >= 36 && type <= 39) return { category: 'sailing', isMilitary: false };
  if (type >= 40 && type <= 49) return { category: 'hsc', isMilitary: false }; // high speed craft
  if (type >= 50 && type <= 59) return { category: 'special', isMilitary: false }; // tugs, pilots, SAR
  if (type >= 60 && type <= 69) return { category: 'passenger', isMilitary: false };
  if (type >= 70 && type <= 79) return { category: 'cargo', isMilitary: false };
  if (type >= 80 && type <= 89) return { category: 'tanker', isMilitary: false };
  if (type >= 90 && type <= 99) return { category: 'other', isMilitary: false };
  return { category: 'unknown', isMilitary: false };
}

// Additional military detection from vessel name
function isMilitaryByName(name: string): boolean {
  if (!name) return false;
  const n = name.toUpperCase();
  const milPatterns = [
    /^USS /, /^HMS /, /^HMCS /, /^HMAS /, /^INS /, /^KRI /,
    /^TCG /, /^FS /, /^FGS /, /^ITS /, /^ESPS /,
    /^BRP /, /^ROKS /, /^JS /, /^PLAN /,
    /WARSHIP/, /NAVAL/, /NAVY/,
  ];
  return milPatterns.some(p => p.test(n));
}

// Vessel metadata cache (fetched separately)
let vesselMetadata = new Map<number, {
  name: string;
  shipType: number;
  destination: string;
  callSign: string;
  imo: number;
}>();
let metadataLastFetch = 0;

async function fetchVesselMetadata(): Promise<void> {
  // Refresh metadata every 30 minutes
  if (Date.now() - metadataLastFetch < 30 * 60 * 1000 && vesselMetadata.size > 0) return;

  try {
    const response = await fetch('https://meri.digitraffic.fi/api/ais/v1/vessels', {
      headers: { 'Accept-Encoding': 'gzip' },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      console.warn(`[Ships] Metadata API returned ${response.status}`);
      return;
    }

    const data = await response.json() as Array<{
      mmsi: number;
      name: string;
      shipType: number;
      destination: string;
      callSign: string;
      imo: number;
    }>;

    vesselMetadata = new Map();
    for (const v of data) {
      vesselMetadata.set(v.mmsi, {
        name: v.name || '',
        shipType: v.shipType || 0,
        destination: v.destination || '',
        callSign: v.callSign || '',
        imo: v.imo || 0,
      });
    }

    console.log(`[Ships] Loaded metadata for ${vesselMetadata.size} vessels`);
    metadataLastFetch = Date.now();
  } catch (err) {
    console.warn('[Ships] Metadata fetch error:', err);
  }
}

export async function fetchShipPositions(): Promise<ShipState[]> {
  const cacheKey = 'ship_positions';
  const cached = cache.get<ShipState[]>(cacheKey);
  if (cached) return cached;

  try {
    // Fetch metadata first (cached internally)
    await fetchVesselMetadata();

    // Fetch positions
    const response = await fetch('https://meri.digitraffic.fi/api/ais/v1/locations', {
      headers: { 'Accept-Encoding': 'gzip' },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      console.warn(`[Ships] Positions API returned ${response.status}`);
      return [];
    }

    const data = await response.json() as {
      type: string;
      features: Array<{
        mmsi: number;
        geometry: { coordinates: [number, number] };
        properties: {
          sog: number;
          cog: number;
          heading: number;
          navStat: number;
          shipType?: number;
        };
      }>;
    };

    if (!data.features) return [];

    const ships: ShipState[] = data.features
      .filter(f => f.geometry?.coordinates && f.geometry.coordinates[0] !== 0 && f.geometry.coordinates[1] !== 0)
      .map(f => {
        const meta = vesselMetadata.get(f.mmsi);
        const shipType = f.properties.shipType || meta?.shipType || 0;
        const classification = classifyShipType(shipType);
        const name = meta?.name || '';
        const milByName = isMilitaryByName(name);

        return {
          mmsi: f.mmsi,
          name: name,
          latitude: f.geometry.coordinates[1],
          longitude: f.geometry.coordinates[0],
          heading: f.properties.heading > 0 && f.properties.heading < 360 ? f.properties.heading : null,
          speed: f.properties.sog || null,
          course: f.properties.cog || null,
          navStatus: f.properties.navStat,
          shipType,
          destination: meta?.destination || '',
          callSign: meta?.callSign || '',
          imo: meta?.imo || 0,
          isMilitary: classification.isMilitary || milByName,
          shipCategory: milByName ? 'military' : classification.category,
        };
      });

    const milCount = ships.filter(s => s.isMilitary).length;
    cache.set(cacheKey, ships, 55000); // cache 55s (refresh every 60s)
    console.log(`[Ships] Fetched ${ships.length} vessels (${milCount} military)`);
    return ships;
  } catch (error) {
    console.error('[Ships] Fetch error:', error);
    return [];
  }
}
