import { useState } from 'react';
import {
  Layers, Plane, Satellite, Crosshair, Flame,
  Radio, ChevronLeft, ChevronRight, Shield, Map, Anchor
} from 'lucide-react';
import { useStore } from '../../store';
import type { LayerVisibility } from '../../types';

const LAYER_CONFIG: Array<{
  key: keyof LayerVisibility;
  label: string;
  icon: React.ReactNode;
  color: string;
}> = [
  { key: 'conflicts', label: 'Conflict Zones', icon: <Crosshair size={16} />, color: 'text-red-400' },
  { key: 'aircraft', label: 'Aircraft', icon: <Plane size={16} />, color: 'text-blue-400' },
  { key: 'ships', label: 'Ships (Baltic Sea)', icon: <Anchor size={16} />, color: 'text-cyan-400' },
  { key: 'satellites', label: 'Satellites', icon: <Satellite size={16} />, color: 'text-purple-400' },
  { key: 'militaryBases', label: 'Military Bases', icon: <Shield size={16} />, color: 'text-amber-400' },
  { key: 'fires', label: 'Fire Hotspots', icon: <Flame size={16} />, color: 'text-orange-400' },
  { key: 'seismic', label: 'Seismic Events', icon: <Radio size={16} />, color: 'text-yellow-400' },
];

export function LeftSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { layers, toggleLayer, conflictZones, setMapView, setSelectedItem, mapStyle, setMapStyle } = useStore();

  if (collapsed) {
    return (
      <aside className="w-10 bg-osint-panel border-r border-osint-border flex flex-col items-center pt-2 shrink-0">
        <button
          onClick={() => setCollapsed(false)}
          className="p-1.5 hover:bg-osint-bg rounded text-osint-muted"
        >
          <ChevronRight size={16} />
        </button>
        <div className="mt-4 flex flex-col gap-2">
          {LAYER_CONFIG.map(({ key, icon, color }) => (
            <button
              key={key}
              onClick={() => toggleLayer(key)}
              className={`p-1.5 rounded transition-colors ${
                layers[key] ? color + ' bg-osint-bg' : 'text-gray-600'
              }`}
              title={key}
            >
              {icon}
            </button>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-72 bg-osint-panel border-r border-osint-border flex flex-col shrink-0 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-osint-border">
        <div className="flex items-center gap-2 text-sm font-semibold text-osint-text">
          <Layers size={16} />
          Layers & Filters
        </div>
        <button
          onClick={() => setCollapsed(true)}
          className="p-1 hover:bg-osint-bg rounded text-osint-muted"
        >
          <ChevronLeft size={16} />
        </button>
      </div>

      {/* Layer toggles */}
      <div className="p-3 border-b border-osint-border">
        <h3 className="text-xs font-semibold text-osint-muted uppercase tracking-wider mb-2">
          Map Layers
        </h3>
        <div className="space-y-1">
          {LAYER_CONFIG.map(({ key, label, icon, color }) => (
            <button
              key={key}
              onClick={() => toggleLayer(key)}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm transition-colors ${
                layers[key]
                  ? 'bg-osint-bg ' + color
                  : 'text-gray-500 hover:text-gray-400 hover:bg-osint-bg/50'
              }`}
            >
              {icon}
              <span>{label}</span>
              <div
                className={`ml-auto w-8 h-4 rounded-full transition-colors ${
                  layers[key] ? 'bg-osint-accent' : 'bg-gray-700'
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded-full bg-white shadow transform transition-transform ${
                    layers[key] ? 'translate-x-4' : 'translate-x-0.5'
                  } translate-y-[1px]`}
                />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Map Style */}
      <div className="p-3 border-b border-osint-border">
        <h3 className="text-xs font-semibold text-osint-muted uppercase tracking-wider mb-2 flex items-center gap-1">
          <Map size={12} />
          Map Style
        </h3>
        <div className="grid grid-cols-2 gap-1">
          {([
            { key: 'dark' as const, label: 'Dark' },
            { key: 'satellite' as const, label: 'Satellite' },
            { key: 'streets' as const, label: 'Streets' },
            { key: 'topo' as const, label: 'Terrain' },
          ]).map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setMapStyle(key)}
              className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                mapStyle === key
                  ? 'bg-osint-accent text-white'
                  : 'bg-osint-bg text-osint-muted hover:text-osint-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Conflict Index */}
      <div className="flex-1 overflow-y-auto p-3">
        <h3 className="text-xs font-semibold text-osint-muted uppercase tracking-wider mb-2">
          Conflict Index
        </h3>
        {conflictZones.length === 0 ? (
          <p className="text-xs text-gray-500 italic">Loading conflict data...</p>
        ) : (
          <div className="space-y-1">
            {conflictZones
              .sort((a, b) => b.event_count - a.event_count)
              .slice(0, 20)
              .map((zone, i) => {
                const severity = zone.avg_severity || 0;
                const color =
                  severity >= 7 ? 'text-red-400 border-red-800' :
                  severity >= 4 ? 'text-amber-400 border-amber-800' :
                  'text-yellow-400 border-yellow-800';

                return (
                  <button
                    key={`${zone.country}-${zone.region}-${i}`}
                    onClick={() => {
                      setMapView([zone.center_lat, zone.center_lon], 6);
                      setSelectedItem({ type: 'conflict', data: zone });
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded border border-transparent hover:border-osint-border hover:bg-osint-bg/50 transition-colors ${color}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium truncate">
                        {zone.country}{zone.region ? ` - ${zone.region}` : ''}
                      </span>
                    </div>
                    {zone.total_fatalities > 0 && (
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-osint-muted">
                          {zone.total_fatalities} fatalities
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
          </div>
        )}
      </div>
    </aside>
  );
}
