import { useMemo, useCallback } from 'react';
import { Marker, Tooltip } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import { useStore } from '../../store';

// Icon cache — key by color + rounded heading
const iconCache = new Map<string, L.DivIcon>();

function getPlaneIcon(color: string, heading: number, isMil: boolean): L.DivIcon {
  const rounded = Math.round(heading / 10) * 10;
  const size = isMil ? 22 : 16;
  const key = `ac-${color}-${rounded}-${size}`;
  let icon = iconCache.get(key);
  if (!icon) {
    // Stroked line-art plane icon (satellite-style)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${isMil ? 2.5 : 2}" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${rounded}deg);transform-origin:center">
      <path d="M12 2v8"/>
      <path d="M4.93 10.93 12 10 19.07 10.93"/>
      <path d="M12 10v6"/>
      <path d="M8 18l4-2 4 2"/>
    </svg>`;
    icon = L.divIcon({
      html: svg,
      className: '',
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
    iconCache.set(key, icon);
  }
  return icon;
}

export function AircraftLayer() {
  const { aircraft, setSelectedItem, setRightPanel, searchQuery } = useStore();

  const aircraftList = useMemo(() => {
    const all = Array.from(aircraft.values());
    const filtered = searchQuery.trim()
      ? (() => {
          const q = searchQuery.toLowerCase();
          return all.filter(ac =>
            ac.callsign?.toLowerCase().includes(q) ||
            ac.icao24.toLowerCase().includes(q) ||
            ac.originCountry.toLowerCase().includes(q)
          );
        })()
      : all;
    return filtered;
  }, [aircraft, searchQuery]);

  const handleClick = useCallback((ac: typeof aircraftList[0]) => {
    setSelectedItem({ type: 'aircraft', data: ac });
    setRightPanel('details');
  }, [setSelectedItem, setRightPanel]);

  return (
    <MarkerClusterGroup
      chunkedLoading
      maxClusterRadius={40}
      spiderfyOnMaxZoom
      disableClusteringAtZoom={7}
      iconCreateFunction={(cluster: L.MarkerCluster) => {
        const count = cluster.getChildCount();
        const size = count > 100 ? 40 : count > 10 ? 32 : 24;
        return L.divIcon({
          html: `<div style="background:rgba(59,130,246,0.7);color:#fff;border-radius:50%;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;border:2px solid rgba(59,130,246,0.9)">${count}</div>`,
          className: '',
          iconSize: [size, size],
        });
      }}
    >
      {aircraftList.map((ac) => {
        const isMil = ac.isMilitary;
        const color = isMil ? '#ef4444' : ac.onGround ? '#6b7280' : '#3b82f6';
        const heading = ac.trueTrack ?? 0;

        return (
          <Marker
            key={ac.icao24}
            position={[ac.latitude, ac.longitude]}
            icon={getPlaneIcon(color, heading, isMil)}
            zIndexOffset={isMil ? 500 : 0}
            eventHandlers={{ click: () => handleClick(ac) }}
          >
            <Tooltip
              direction="top"
              offset={[0, -8]}
              className="!bg-osint-panel !text-osint-text !border-osint-border !text-xs !px-2 !py-1 !rounded !shadow-lg"
            >
              <div>
                <strong>{ac.callsign || ac.icao24.toUpperCase()}</strong>
                {isMil && <span className="text-red-400 ml-1">MIL</span>}
                <br />
                <span className="text-osint-muted">
                  {ac.originCountry}
                  {ac.baroAltitude ? ` | ${Math.round(ac.baroAltitude * 3.281).toLocaleString()} ft` : ''}
                  {ac.velocity ? ` | ${Math.round(ac.velocity * 1.944)} kts` : ''}
                </span>
              </div>
            </Tooltip>
          </Marker>
        );
      })}
    </MarkerClusterGroup>
  );
}
