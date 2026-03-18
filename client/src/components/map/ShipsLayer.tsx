import { useMemo, useCallback } from 'react';
import { Marker, Tooltip } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import { useStore } from '../../store';

const SHIP_CATEGORY_LABELS: Record<string, string> = {
  military: 'Military', cargo: 'Cargo', tanker: 'Tanker', passenger: 'Passenger',
  fishing: 'Fishing', special: 'Special', hsc: 'High Speed',
  sailing: 'Sailing', other: 'Other', unknown: 'Unknown',
};

const CATEGORY_COLORS: Record<string, string> = {
  cargo: '#f59e0b', tanker: '#8b5cf6', passenger: '#3b82f6',
  fishing: '#22c55e', special: '#ec4899', military: '#ef4444',
  unknown: '#64748b', other: '#64748b', hsc: '#06b6d4', sailing: '#f97316',
};

// Icon cache — key by color + rounded heading + size
const iconCache = new Map<string, L.DivIcon>();

function getShipIcon(color: string, heading: number, isMil: boolean): L.DivIcon {
  const rounded = Math.round(heading / 10) * 10;
  const size = isMil ? 20 : 14;
  const key = `ship-${color}-${rounded}-${size}`;
  let icon = iconCache.get(key);
  if (!icon) {
    // Stroked line-art ship icon (satellite-style)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${isMil ? 2.5 : 2}" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${rounded}deg);transform-origin:center">
      <path d="M12 2L12 10"/>
      <path d="M5 12l7-2 7 2"/>
      <path d="M5 12c0 4 3 8 7 8s7-4 7-8"/>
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

export function ShipsLayer() {
  const { ships, setSelectedItem, setRightPanel, searchQuery } = useStore();

  const shipList = useMemo(() => {
    if (!searchQuery.trim()) return ships;
    const q = searchQuery.toLowerCase();
    return ships.filter(s =>
      s.name?.toLowerCase().includes(q) ||
      s.mmsi.toString().includes(q) ||
      s.destination?.toLowerCase().includes(q) ||
      s.callSign?.toLowerCase().includes(q)
    );
  }, [ships, searchQuery]);

  const handleClick = useCallback((ship: typeof ships[0]) => {
    setSelectedItem({ type: 'ship', data: ship });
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
          html: `<div style="background:rgba(6,182,212,0.7);color:#fff;border-radius:50%;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;border:2px solid rgba(6,182,212,0.9)">${count}</div>`,
          className: '',
          iconSize: [size, size],
        });
      }}
    >
      {shipList.map((ship) => {
        const isMil = ship.isMilitary;
        const color = isMil ? '#ef4444' : CATEGORY_COLORS[ship.shipCategory] || '#64748b';
        const heading = ship.heading ?? ship.course ?? 0;

        return (
          <Marker
            key={ship.mmsi}
            position={[ship.latitude, ship.longitude]}
            icon={getShipIcon(color, heading, isMil)}
            zIndexOffset={isMil ? 500 : 0}
            eventHandlers={{ click: () => handleClick(ship) }}
          >
            <Tooltip
              direction="top"
              offset={[0, -8]}
              className="!bg-osint-panel !text-osint-text !border-osint-border !text-xs !px-2 !py-1 !rounded !shadow-lg"
            >
              <div>
                <strong>{ship.name || `MMSI: ${ship.mmsi}`}</strong>
                {isMil && <span className="text-red-400 ml-1">MIL</span>}
                <br />
                <span className="text-osint-muted">
                  {SHIP_CATEGORY_LABELS[ship.shipCategory] || ship.shipCategory}
                  {ship.speed ? ` | ${ship.speed.toFixed(1)} kts` : ''}
                  {ship.destination ? ` | → ${ship.destination}` : ''}
                </span>
              </div>
            </Tooltip>
          </Marker>
        );
      })}
    </MarkerClusterGroup>
  );
}
