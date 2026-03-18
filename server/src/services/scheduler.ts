import { config } from '../config.js';
import { broadcast, broadcastToViewport } from '../ws/index.js';
import { fetchAircraftStates } from './opensky.js';
import { fetchTLEData, propagateSatellites } from './celestrak.js';
import { fetchN2YOSatellites } from './n2yo.js';
import { fetchGdeltConflicts, fetchGdeltNews } from './gdelt.js';
import { fetchRSSFeeds } from './rss.js';
import { fetchFIRMSData } from './firms.js';
import { fetchNewsAPIArticles } from './newsapi.js';
import { fetchReliefWebReports } from './reliefweb.js';
import { fetchSeismicData } from './usgs.js';
import { loadMilitaryBases } from './militaryBases.js';
import { fetchShipPositions } from './ships.js';

interface ServiceStatus {
  name: string;
  status: 'live' | 'delayed' | 'error' | 'disabled' | 'initializing';
  lastUpdate: string | null;
  error?: string;
}

const serviceStatuses = new Map<string, ServiceStatus>();

function updateStatus(name: string, status: ServiceStatus['status'], error?: string): void {
  serviceStatuses.set(name, {
    name,
    status,
    lastUpdate: status === 'live' ? new Date().toISOString() : serviceStatuses.get(name)?.lastUpdate || null,
    error,
  });
}

export function getServiceStatuses(): ServiceStatus[] {
  return Array.from(serviceStatuses.values());
}

async function runService(name: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    updateStatus(name, 'initializing');
    await fn();
    updateStatus(name, 'live');
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`[Scheduler] ${name} error:`, msg);
    updateStatus(name, 'error', msg);
  }
}

function scheduleRepeating(name: string, fn: () => Promise<unknown>, intervalMs: number): void {
  // Run immediately
  runService(name, fn);
  // Then repeat
  setInterval(() => runService(name, fn), intervalMs);
}

export function startAllServices(): void {
  console.log('[Scheduler] Starting all data services...');

  // Load static data
  loadMilitaryBases();

  // GDELT conflicts + news (every 15 min)
  scheduleRepeating('gdelt', async () => {
    await fetchGdeltConflicts();
    await fetchGdeltNews();
  }, config.gdelt.refreshInterval);

  // RSS feeds (every 5 min)
  scheduleRepeating('rss', fetchRSSFeeds, config.rss.refreshInterval);

  // ReliefWeb (every 15 min)
  scheduleRepeating('reliefweb', fetchReliefWebReports, config.reliefweb.refreshInterval);

  // CelesTrak TLE data (every 4 hours)
  scheduleRepeating('celestrak', fetchTLEData, config.celestrak.refreshInterval);

  // N2YO supplemental satellites (every 10 min, deduplicated)
  if (config.n2yo.apiKey) {
    // Delay N2YO start by 30s to let CelesTrak load first (avoids duplicates)
    setTimeout(() => {
      scheduleRepeating('n2yo', fetchN2YOSatellites, config.n2yo.refreshInterval);
    }, 30000);
  } else {
    updateStatus('n2yo', 'disabled', 'No N2YO_API_KEY configured');
  }

  // NewsAPI conflict news (every 15 min)
  if (config.newsapi.apiKey) {
    scheduleRepeating('newsapi', fetchNewsAPIArticles, config.newsapi.refreshInterval);
  } else {
    updateStatus('newsapi', 'disabled', 'No NEWSAPI_KEY configured');
  }

  // NASA FIRMS fire data (every 30 min)
  if (config.firms.mapKey) {
    scheduleRepeating('firms', async () => { await fetchFIRMSData(); }, config.firms.refreshInterval);
  } else {
    updateStatus('firms', 'disabled', 'No FIRMS_MAP_KEY configured');
  }

  // USGS earthquakes (every 5 min)
  scheduleRepeating('usgs', async () => {
    const events = await fetchSeismicData();
    if (events.length > 0) {
      broadcast('seismic_update', events);
    }
  }, config.usgs.refreshInterval);

  // Aircraft updates via OpenSky (every 15 seconds)
  // Cap at 3000 markers, prioritize military
  scheduleRepeating('opensky', async () => {
    const aircraft = await fetchAircraftStates();
    if (aircraft.length > 0) {
      broadcastToViewport(
        'aircraft_update',
        aircraft.map(a => ({ ...a, latitude: a.latitude, longitude: a.longitude })),
        { maxItems: 3000, priorityKey: 'isMilitary' },
      );
    }
  }, config.opensky.refreshInterval);

  // Ship tracking via Digitraffic AIS (every 60 seconds)
  // Cap at 3000 markers, prioritize military
  scheduleRepeating('ships', async () => {
    const ships = await fetchShipPositions();
    if (ships.length > 0) {
      broadcastToViewport(
        'ship_update',
        ships,
        { maxItems: 3000, priorityKey: 'isMilitary' },
      );
    }
  }, 60_000);

  // Satellite position propagation (every 10 seconds instead of 5)
  // Cap at 2000 satellites
  setInterval(() => {
    try {
      let positions = propagateSatellites();
      if (positions.length > 2000) {
        // Keep military + stations, sample the rest
        const important = positions.filter(p => p.category === 'military' || p.category === 'station');
        const rest = positions.filter(p => p.category !== 'military' && p.category !== 'station');
        const slots = 2000 - important.length;
        const step = Math.ceil(rest.length / slots);
        positions = [...important, ...rest.filter((_, i) => i % step === 0).slice(0, slots)];
      }
      if (positions.length > 0) {
        broadcast('satellite_positions', positions);
      }
    } catch (error) {
      console.error('[Scheduler] Satellite propagation error:', error);
    }
  }, 10_000); // 10s instead of 5s

  // Broadcast service statuses every 30 seconds
  setInterval(() => {
    broadcast('feed_status', Object.fromEntries(
      Array.from(serviceStatuses.entries()).map(([k, v]) => [k, v.status]),
    ));
  }, 30000);

  console.log('[Scheduler] All services started');
}
