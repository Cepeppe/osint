import { useMemo } from 'react';
import { Marker, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import { useStore } from '../../store';

// Custom icon for military bases
const BASE_ICONS: Record<string, L.DivIcon> = {};

function getBaseIcon(type: string): L.DivIcon {
  if (!BASE_ICONS[type]) {
    const t = type.toLowerCase();
    const isRadar = t.includes('radar') || t.includes('early warning') || t.includes('missile warning') || t.includes('missile defense');
    const isNuclear = t.includes('nuclear') || t.includes('enrichment') || t.includes('reprocessing');
    const isIntel = t.includes('intelligence') || t.includes('signals') || t.includes('cyber');
    const isSpecOps = t.includes('special operations');
    const isTesting = t.includes('testing') || t.includes('test facility') || t.includes('research');
    const isNaval = t.includes('naval') || t.includes('submarine') || t.includes('port');
    const isAir = t.includes('air') || t.includes('airfield') || t.includes('bomber');
    const isHQ = t.includes('headquarters') || t.includes('hq');
    const isSpace = t.includes('space') || t.includes('cosmodrome') || t.includes('launch');
    const isMissile = t.includes('missile') && !isRadar;
    const isCommand = t.includes('command & control');

    let symbol = '&#9733;'; // star default
    let bgColor = '#d97706'; // amber default
    if (isRadar) { symbol = '&#9737;'; bgColor = '#06b6d4'; } // radar/sun symbol - cyan
    else if (isNuclear) { symbol = '&#9762;'; bgColor = '#f59e0b'; } // radioactive - amber
    else if (isIntel) { symbol = '&#128065;'; bgColor = '#6366f1'; } // eye - indigo
    else if (isSpecOps) { symbol = '&#9876;'; bgColor = '#059669'; } // crossed swords - emerald
    else if (isTesting) { symbol = '&#9881;'; bgColor = '#78716c'; } // gear - stone
    else if (isNaval) { symbol = '&#9875;'; bgColor = '#2563eb'; } // anchor - blue
    else if (isAir) { symbol = '&#9992;'; bgColor = '#7c3aed'; } // plane - violet
    else if (isSpace || isMissile) { symbol = '&#9730;'; bgColor = '#0ea5e9'; } // rocket - sky
    else if (isHQ || isCommand) { symbol = '&#9733;'; bgColor = '#dc2626'; } // star - red

    BASE_ICONS[type] = L.divIcon({
      html: `<div style="
        background: ${bgColor};
        width: 20px;
        height: 20px;
        border-radius: 3px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        color: white;
        border: 1px solid rgba(255,255,255,0.3);
        box-shadow: 0 1px 4px rgba(0,0,0,0.5);
      ">${symbol}</div>`,
      className: '',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });
  }
  return BASE_ICONS[type];
}

export function MilitaryBasesLayer() {
  const { militaryBases, setSelectedItem, setRightPanel, searchQuery } = useStore();

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return militaryBases;
    const q = searchQuery.toLowerCase();
    return militaryBases.filter(b =>
      b.name.toLowerCase().includes(q) ||
      b.country.toLowerCase().includes(q) ||
      b.type.toLowerCase().includes(q) ||
      b.branch.toLowerCase().includes(q) ||
      b.operator.toLowerCase().includes(q)
    );
  }, [militaryBases, searchQuery]);

  return (
    <>
      {filtered.map((base) => (
        <Marker
          key={base.id}
          position={[base.latitude, base.longitude]}
          icon={getBaseIcon(base.type)}
          eventHandlers={{
            click: () => {
              setSelectedItem({ type: 'base', data: base });
              setRightPanel('details');
            },
          }}
        >
          <Tooltip
            direction="top"
            offset={[0, -12]}
            className="!bg-osint-panel !text-osint-text !border-osint-border !text-xs !px-2 !py-1 !rounded"
          >
            <div>
              <strong>{base.name}</strong>
              <br />
              <span className="text-osint-muted">
                {base.type} | {base.branch} | {base.country}
              </span>
            </div>
          </Tooltip>
        </Marker>
      ))}
    </>
  );
}
