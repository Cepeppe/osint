import { useMemo, useCallback } from 'react';
import { Marker, Tooltip } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import { useStore } from '../../store';

const CATEGORY_COLORS: Record<string, string> = {
  military: '#ef4444',
  comms: '#3b82f6',
  'earth-obs': '#22c55e',
  navigation: '#f59e0b',
  station: '#a855f7',
  other: '#6b7280',
};

const STATION_DUPLICATE_IDS = new Set([49044, 53239, 54216]);

function stationIcon(isIss: boolean) {
  const size = 34;
  const color = isIss ? '#facc15' : '#c084fc';
  const panelColor = isIss ? '#3b82f6' : '#8b5cf6';
  const glowColor = isIss ? 'rgba(250,204,21,0.6)' : 'rgba(192,132,252,0.5)';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 48 48" fill="none">
    <line x1="6" y1="24" x2="42" y2="24" stroke="${color}" stroke-width="2"/>
    <rect x="19" y="20" width="10" height="8" rx="2" fill="${color}" fill-opacity="0.4" stroke="${color}" stroke-width="1.2"/>
    <rect x="2" y="10" width="8" height="6" rx="0.5" fill="${panelColor}" fill-opacity="0.5" stroke="${panelColor}" stroke-width="1"/>
    <rect x="2" y="32" width="8" height="6" rx="0.5" fill="${panelColor}" fill-opacity="0.5" stroke="${panelColor}" stroke-width="1"/>
    <line x1="6" y1="16" x2="6" y2="32" stroke="${color}" stroke-width="1"/>
    <rect x="12" y="8" width="7" height="6" rx="0.5" fill="${panelColor}" fill-opacity="0.4" stroke="${panelColor}" stroke-width="0.8"/>
    <rect x="12" y="34" width="7" height="6" rx="0.5" fill="${panelColor}" fill-opacity="0.4" stroke="${panelColor}" stroke-width="0.8"/>
    <line x1="15.5" y1="14" x2="15.5" y2="34" stroke="${color}" stroke-width="0.8"/>
    <rect x="29" y="8" width="7" height="6" rx="0.5" fill="${panelColor}" fill-opacity="0.4" stroke="${panelColor}" stroke-width="0.8"/>
    <rect x="29" y="34" width="7" height="6" rx="0.5" fill="${panelColor}" fill-opacity="0.4" stroke="${panelColor}" stroke-width="0.8"/>
    <line x1="32.5" y1="14" x2="32.5" y2="34" stroke="${color}" stroke-width="0.8"/>
    <rect x="38" y="10" width="8" height="6" rx="0.5" fill="${panelColor}" fill-opacity="0.5" stroke="${panelColor}" stroke-width="1"/>
    <rect x="38" y="32" width="8" height="6" rx="0.5" fill="${panelColor}" fill-opacity="0.5" stroke="${panelColor}" stroke-width="1"/>
    <line x1="42" y1="16" x2="42" y2="32" stroke="${color}" stroke-width="1"/>
  </svg>`;
  return L.divIcon({
    html: `<div style="filter: drop-shadow(0 0 8px ${glowColor})">${svg}</div>`,
    className: 'satellite-icon',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

const issIcon = stationIcon(true);
const cssIcon = stationIcon(false);

function makeSatIcon(color: string, svgContent: string, size = 18) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svgContent}</svg>`;
  return L.divIcon({
    html: svg,
    className: 'satellite-icon',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

// Military – crosshair/satellite
const milSatIcon = makeSatIcon('#ef4444', `
  <path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/>
  <path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/>
`, 20);

// Communications – radio/signal
const commsSatIcon = makeSatIcon('#3b82f6', `
  <path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/>
  <path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/>
`);

// Earth observation – eye/globe
const earthObsSatIcon = makeSatIcon('#22c55e', `
  <path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/>
  <path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/>
`);

// Navigation – compass/GPS
const navSatIcon = makeSatIcon('#f59e0b', `
  <path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/>
  <path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/>
`);

// Other/default
const otherSatIcon = makeSatIcon('#6b7280', `
  <path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/>
  <path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/>
`);

const CATEGORY_ICONS: Record<string, L.DivIcon> = {
  military: milSatIcon,
  comms: commsSatIcon,
  'earth-obs': earthObsSatIcon,
  navigation: navSatIcon,
  other: otherSatIcon,
};

export function SatelliteLayer() {
  const { satellites, setSelectedItem, setRightPanel, searchQuery } = useStore();

  const { stations, militarySats, regularSats } = useMemo(() => {
    let list = satellites.filter(sat => !STATION_DUPLICATE_IDS.has(sat.noradId));
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(sat =>
        sat.name.toLowerCase().includes(q) ||
        sat.category.toLowerCase().includes(q) ||
        sat.country.toLowerCase().includes(q) ||
        String(sat.noradId).includes(q)
      );
    }
    return {
      stations: list.filter(s => s.noradId === 25544 || s.noradId === 48274),
      militarySats: list.filter(s => s.category === 'military' && s.noradId !== 25544 && s.noradId !== 48274),
      regularSats: list.filter(s => s.category !== 'military' && s.noradId !== 25544 && s.noradId !== 48274),
    };
  }, [satellites, searchQuery]);

  const handleClick = useCallback((sat: typeof satellites[0]) => {
    setSelectedItem({ type: 'satellite', data: sat });
    setRightPanel('details');
  }, [setSelectedItem, setRightPanel]);

  return (
    <>
      {/* Stations: always visible, never clustered */}
      {stations.map((sat) => {
        const isIss = sat.noradId === 25544;
        return (
          <Marker
            key={sat.noradId}
            position={[sat.latitude, sat.longitude]}
            icon={isIss ? issIcon : cssIcon}
            zIndexOffset={1000}
            eventHandlers={{ click: () => handleClick(sat) }}
          >
            <Tooltip
              direction="top"
              offset={[0, -16]}
              className="!bg-osint-panel !text-osint-text !border-osint-border !text-xs !px-2 !py-1 !rounded"
            >
              <div>
                <strong>{isIss ? 'International Space Station' : 'Chinese Space Station'}</strong>
                <br />
                <span className="text-osint-muted">
                  {Math.round(sat.altitude)} km | {sat.velocity.toFixed(1)} km/s
                </span>
              </div>
            </Tooltip>
          </Marker>
        );
      })}

      {/* All other satellites: clustered */}
      <MarkerClusterGroup
        chunkedLoading
        maxClusterRadius={50}
        spiderfyOnMaxZoom
        disableClusteringAtZoom={8}
        iconCreateFunction={(cluster: L.MarkerCluster) => {
          const count = cluster.getChildCount();
          const size = count > 100 ? 40 : count > 10 ? 32 : 24;
          return L.divIcon({
            html: `<div style="background:rgba(168,85,247,0.7);color:#fff;border-radius:50%;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;border:2px solid rgba(168,85,247,0.9)">${count}</div>`,
            className: '',
            iconSize: [size, size],
          });
        }}
      >
        {militarySats.map((sat) => (
          <Marker
            key={sat.noradId}
            position={[sat.latitude, sat.longitude]}
            icon={milSatIcon}
            zIndexOffset={500}
            eventHandlers={{ click: () => handleClick(sat) }}
          >
            <Tooltip
              direction="top"
              offset={[0, -10]}
              className="!bg-osint-panel !text-osint-text !border-osint-border !text-xs !px-2 !py-1 !rounded"
            >
              <div>
                <strong>{sat.name}</strong>
                <span className="text-red-400 ml-1">MIL</span>
                <br />
                <span className="text-osint-muted">
                  {Math.round(sat.altitude)} km | {sat.country}
                </span>
              </div>
            </Tooltip>
          </Marker>
        ))}

        {regularSats.map((sat) => {
          const icon = CATEGORY_ICONS[sat.category] || CATEGORY_ICONS.other;
          return (
            <Marker
              key={sat.noradId}
              position={[sat.latitude, sat.longitude]}
              icon={icon}
              eventHandlers={{ click: () => handleClick(sat) }}
            >
              <Tooltip
                direction="top"
                offset={[0, -10]}
                className="!bg-osint-panel !text-osint-text !border-osint-border !text-xs !px-2 !py-1 !rounded"
              >
                <div>
                  <strong>{sat.name}</strong>
                  <br />
                  <span className="text-osint-muted">
                    {sat.category} | {Math.round(sat.altitude)} km | {sat.country}
                  </span>
                </div>
              </Tooltip>
            </Marker>
          );
        })}
      </MarkerClusterGroup>
    </>
  );
}
