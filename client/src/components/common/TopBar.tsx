import { Search, Bell, Settings, Globe } from 'lucide-react';
import { useStore } from '../../store';

export function TopBar() {
  const { searchQuery, setSearchQuery } = useStore();

  return (
    <header className="h-12 bg-osint-panel border-b border-osint-border flex items-center px-4 gap-4 shrink-0">
      <div className="flex items-center gap-2 text-osint-accent font-bold text-lg">
        <Globe size={20} />
        <span>OSINT Dashboard</span>
      </div>

      <div className="flex-1 max-w-md mx-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-osint-muted" />
          <input
            type="text"
            placeholder="Search callsign, location, satellite..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-osint-bg border border-osint-border rounded-md pl-9 pr-4 py-1.5 text-sm text-osint-text placeholder:text-osint-muted focus:outline-none focus:border-osint-accent"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button className="p-2 hover:bg-osint-bg rounded-md text-osint-muted hover:text-osint-text transition-colors">
          <Bell size={18} />
        </button>
        <button className="p-2 hover:bg-osint-bg rounded-md text-osint-muted hover:text-osint-text transition-colors">
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}
