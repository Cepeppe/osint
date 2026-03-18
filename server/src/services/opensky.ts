import { config } from '../config.js';
import { cache } from '../utils/cache.js';
import { classifyAircraft } from '../utils/military.js';
import { createBucket, acquireToken } from '../utils/rateLimiter.js';

export interface AircraftState {
  icao24: string;
  callsign: string;
  originCountry: string;
  timePosition: number;
  lastContact: number;
  latitude: number;
  longitude: number;
  baroAltitude: number | null;
  onGround: boolean;
  velocity: number | null;
  trueTrack: number | null;
  verticalRate: number | null;
  geoAltitude: number | null;
  squawk: string | null;
  spi: boolean;
  positionSource: number;
  // enriched
  isMilitary: boolean;
  militaryCountry?: string;
  militaryConfidence?: string;
  category: 'commercial' | 'cargo' | 'military' | 'government' | 'private' | 'unknown';
}

// Init rate limiter
createBucket('opensky', 4, 0.8); // 4 max tokens, 0.8 tokens/sec refill

// Backoff when rate limited
let rateLimitedUntil = 0;

// OAuth2 token management
let accessToken = '';
let tokenExpiresAt = 0;

// Multi-account basic auth rotation
let currentAccountIdx = 0;
const rateLimitedAccounts = new Map<number, number>(); // accountIdx -> rateLimitedUntil

function getNextAccount(): { user: string; pass: string; idx: number } | null {
  const { users, passwords } = config.opensky;
  if (!users.length) return null;

  const now = Date.now();
  // Find first non-rate-limited account starting from current
  for (let i = 0; i < users.length; i++) {
    const idx = (currentAccountIdx + i) % users.length;
    const limitUntil = rateLimitedAccounts.get(idx) || 0;
    if (now >= limitUntil) {
      currentAccountIdx = (idx + 1) % users.length;
      return { user: users[idx], pass: passwords[idx] || '', idx };
    }
  }
  return null; // All accounts rate limited
}

async function getAccessToken(): Promise<string> {
  if (accessToken && Date.now() < tokenExpiresAt) {
    return accessToken;
  }

  if (!config.opensky.clientId || !config.opensky.clientSecret) {
    return '';
  }

  try {
    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: config.opensky.clientId,
      client_secret: config.opensky.clientSecret,
    });

    const response = await fetch(config.opensky.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.error(`[OpenSky] Token request failed: ${response.status}`);
      return '';
    }

    const data = await response.json() as { access_token: string; expires_in: number };
    accessToken = data.access_token;
    // Refresh 60s before expiry
    tokenExpiresAt = Date.now() + (data.expires_in - 60) * 1000;
    console.log(`[OpenSky] OAuth2 token acquired (expires in ${data.expires_in}s)`);
    return accessToken;
  } catch (err) {
    console.error('[OpenSky] Token error:', err);
    return '';
  }
}

export async function fetchAircraftStates(bbox?: {
  south: number;
  west: number;
  north: number;
  east: number;
}): Promise<AircraftState[]> {
  const cacheKey = bbox
    ? `opensky_${bbox.south}_${bbox.west}_${bbox.north}_${bbox.east}`
    : 'opensky_all';

  const cached = cache.get<AircraftState[]>(cacheKey);
  if (cached) return cached;

  // Skip if rate limited (backoff)
  if (Date.now() < rateLimitedUntil) {
    return [];
  }

  await acquireToken('opensky');

  try {
    let url = `${config.opensky.baseUrl}/states/all`;
    const params: string[] = [];

    if (bbox) {
      params.push(`lamin=${bbox.south}`);
      params.push(`lomin=${bbox.west}`);
      params.push(`lamax=${bbox.north}`);
      params.push(`lomax=${bbox.east}`);
    }

    if (params.length) url += '?' + params.join('&');

    const headers: Record<string, string> = {};

    // Try OAuth2 first, then basic auth rotation
    const token = await getAccessToken();
    let usedAccountIdx = -1;
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    } else {
      const account = getNextAccount();
      if (account) {
        headers['Authorization'] = 'Basic ' + Buffer.from(`${account.user}:${account.pass}`).toString('base64');
        usedAccountIdx = account.idx;
      }
    }

    const response = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });

    if (!response.ok) {
      if (response.status === 429) {
        if (usedAccountIdx >= 0) {
          // Rate limit this specific account, try next one next time
          rateLimitedAccounts.set(usedAccountIdx, Date.now() + 120_000);
          const { users } = config.opensky;
          console.warn(`[OpenSky] Account ${users[usedAccountIdx]} rate limited, rotating...`);
          // If other accounts available, don't set global backoff
          const nextAcc = getNextAccount();
          if (!nextAcc) {
            rateLimitedUntil = Date.now() + 120_000;
            console.warn(`[OpenSky] All accounts rate limited, global backoff 2 min`);
          }
        } else {
          rateLimitedUntil = Date.now() + 120_000;
          console.warn(`[OpenSky] Rate limited (429), backing off for 2 minutes`);
        }
      } else {
        console.warn(`[OpenSky] API returned ${response.status}`);
      }
      return [];
    }

    // Reset backoff on success
    rateLimitedUntil = 0;

    const data = await response.json() as { time: number; states: unknown[][] | null };

    if (!data.states) return [];

    const aircraft: AircraftState[] = data.states
      .filter((s) => s[6] != null && s[5] != null) // must have position
      .map((s) => {
        const icao24 = (s[0] as string).trim();
        const callsign = ((s[1] as string) || '').trim();
        const classification = classifyAircraft(icao24, callsign);

        return {
          icao24,
          callsign,
          originCountry: s[2] as string,
          timePosition: s[3] as number,
          lastContact: s[4] as number,
          longitude: s[5] as number,
          latitude: s[6] as number,
          baroAltitude: s[7] as number | null,
          onGround: s[8] as boolean,
          velocity: s[9] as number | null,
          trueTrack: s[10] as number | null,
          verticalRate: s[11] as number | null,
          geoAltitude: s[13] as number | null,
          squawk: s[14] as string | null,
          spi: s[15] as boolean,
          positionSource: s[16] as number,
          isMilitary: classification.isMilitary,
          militaryCountry: classification.militaryCountry,
          militaryConfidence: classification.confidence,
          category: classification.isMilitary ? 'military' : 'unknown',
        };
      });

    cache.set(cacheKey, aircraft, 8000); // cache for 8 seconds
    console.log(`[OpenSky] Fetched ${aircraft.length} aircraft (${aircraft.filter(a => a.isMilitary).length} military)`);
    return aircraft;
  } catch (error) {
    console.error('[OpenSky] Fetch error:', error);
    return [];
  }
}
