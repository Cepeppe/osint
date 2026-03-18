import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const LEGEND_ITEMS = [
  {
    group: 'Aircraft',
    items: [
      { label: 'Civilian', svg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v8"/><path d="M4.93 10.93 12 10 19.07 10.93"/><path d="M12 10v6"/><path d="M8 18l4-2 4 2"/></svg>` },
      { label: 'Military', svg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v8"/><path d="M4.93 10.93 12 10 19.07 10.93"/><path d="M12 10v6"/><path d="M8 18l4-2 4 2"/></svg>` },
      { label: 'On Ground', svg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6b7280" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v8"/><path d="M4.93 10.93 12 10 19.07 10.93"/><path d="M12 10v6"/><path d="M8 18l4-2 4 2"/></svg>` },
    ],
  },
  {
    group: 'Ships',
    items: [
      { label: 'Military', svg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L12 10"/><path d="M5 12l7-2 7 2"/><path d="M5 12c0 4 3 8 7 8s7-4 7-8"/></svg>` },
      { label: 'Cargo', svg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L12 10"/><path d="M5 12l7-2 7 2"/><path d="M5 12c0 4 3 8 7 8s7-4 7-8"/></svg>` },
      { label: 'Tanker', svg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L12 10"/><path d="M5 12l7-2 7 2"/><path d="M5 12c0 4 3 8 7 8s7-4 7-8"/></svg>` },
      { label: 'Passenger', svg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L12 10"/><path d="M5 12l7-2 7 2"/><path d="M5 12c0 4 3 8 7 8s7-4 7-8"/></svg>` },
    ],
  },
  {
    group: 'Satellites',
    items: [
      { label: 'ISS', color: '#facc15', shape: 'station' },
      { label: 'CSS', color: '#c084fc', shape: 'station' },
      { label: 'Military', svg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/><path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/></svg>` },
      { label: 'Comms', svg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/><path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/></svg>` },
      { label: 'Earth Obs.', svg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/><path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/></svg>` },
      { label: 'Navigation', svg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/><path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/></svg>` },
    ],
  },
  {
    group: 'Other',
    items: [
      { label: 'Conflict Zone', color: '#ef4444', shape: 'circle' },
      { label: 'Military Base', svg: `<svg width="16" height="16" viewBox="0 0 20 20"><rect x="1" y="1" width="18" height="18" rx="3" fill="#d97706" stroke="rgba(255,255,255,0.3)" stroke-width="1"/><text x="10" y="14" text-anchor="middle" fill="white" font-size="11">&#9733;</text></svg>` },
      { label: 'Fire Hotspot', color: '#f97316', shape: 'dot' },
      { label: 'Seismic Event', color: '#eab308', shape: 'dot' },
    ],
  },
];

function ShapeIcon({ item }: { item: { svg?: string; color?: string; shape?: string } }) {
  if (item.svg) {
    return <span dangerouslySetInnerHTML={{ __html: item.svg }} className="flex items-center" />;
  }
  if (item.shape === 'station') {
    return (
      <span
        className="inline-block w-4 h-3 rounded-sm border"
        style={{ borderColor: item.color, backgroundColor: `${item.color}33` }}
      />
    );
  }
  if (item.shape === 'circle') {
    return (
      <span
        className="inline-block w-3.5 h-3.5 rounded-full border-2"
        style={{ borderColor: item.color, backgroundColor: `${item.color}33` }}
      />
    );
  }
  if (item.shape === 'diamond') {
    return (
      <span
        className="inline-block w-3 h-3 border-2 rotate-45"
        style={{ borderColor: item.color, backgroundColor: `${item.color}33` }}
      />
    );
  }
  // dot
  return (
    <span
      className="inline-block w-2.5 h-2.5 rounded-full"
      style={{ backgroundColor: item.color }}
    />
  );
}

export function MapLegend() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="absolute bottom-6 left-3 z-[1000] bg-osint-panel/95 backdrop-blur border border-osint-border rounded-lg shadow-lg text-xs select-none max-w-[200px]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-3 py-1.5 text-osint-text font-semibold hover:bg-osint-bg/50 rounded-lg"
      >
        <span>Legend</span>
        {expanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>

      {expanded && (
        <div className="px-3 pb-2 space-y-2">
          {LEGEND_ITEMS.map(({ group, items }) => (
            <div key={group}>
              <div className="text-[10px] text-osint-muted uppercase tracking-wider mb-1">{group}</div>
              <div className="space-y-0.5">
                {items.map(({ label, ...rest }) => (
                  <div key={label} className="flex items-center gap-2">
                    <ShapeIcon item={rest} />
                    <span className="text-osint-text">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
