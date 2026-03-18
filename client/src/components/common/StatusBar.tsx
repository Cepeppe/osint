import { useStore } from '../../store';
import { Wifi, WifiOff } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  live: 'bg-osint-success',
  delayed: 'bg-osint-warning',
  error: 'bg-osint-danger',
  disabled: 'bg-gray-600',
  initializing: 'bg-osint-warning animate-pulse',
};

const SERVICE_LABELS: Record<string, string> = {
  opensky: 'Aircraft',
  celestrak: 'Satellites',
  gdelt: 'GDELT',
  rss: 'RSS',
  reliefweb: 'ReliefWeb',
  firms: 'FIRMS',
  usgs: 'Seismic',
};

export function StatusBar() {
  const { feedStatus, aircraft, satellites } = useStore();
  const aircraftCount = aircraft.size;
  const militaryCount = Array.from(aircraft.values()).filter(a => a.isMilitary).length;
  const satCount = satellites.length;

  return (
    <footer className="h-8 bg-osint-panel border-t border-osint-border flex items-center px-4 text-xs text-osint-muted shrink-0">
      <div className="flex items-center gap-4 flex-1">
        <span className="flex items-center gap-1">
          {Object.keys(feedStatus).length > 0 ? <Wifi size={12} className="text-osint-success" /> : <WifiOff size={12} />}
        </span>

        {Object.entries(feedStatus).map(([key, status]) => (
          <div key={key} className="flex items-center gap-1">
            <div className={`w-2 h-2 rounded-full ${STATUS_COLORS[status] || 'bg-gray-500'}`} />
            <span>{SERVICE_LABELS[key] || key}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-4">
        <span>Aircraft: {aircraftCount} ({militaryCount} mil)</span>
        <span>Satellites: {satCount}</span>
        <span>{new Date().toUTCString().slice(0, -4)} UTC</span>
      </div>
    </footer>
  );
}
