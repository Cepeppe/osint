import { useState } from 'react';
import { ChevronLeft, ChevronRight, Newspaper, Crosshair, Info } from 'lucide-react';
import { useStore } from '../../store';
import { NewsFeed } from '../news/NewsFeed';
import { DetailPanel } from './DetailPanel';
import { EventsPanel } from './EventsPanel';

const TABS = [
  { key: 'details' as const, label: 'Details', icon: <Info size={14} /> },
  { key: 'news' as const, label: 'News', icon: <Newspaper size={14} /> },
  { key: 'events' as const, label: 'Events', icon: <Crosshair size={14} /> },
];

export function RightSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { rightPanel, setRightPanel, selectedItem } = useStore();

  if (collapsed) {
    return (
      <aside className="w-10 bg-osint-panel border-l border-osint-border flex flex-col items-center pt-2 shrink-0">
        <button
          onClick={() => setCollapsed(false)}
          className="p-1.5 hover:bg-osint-bg rounded text-osint-muted"
        >
          <ChevronLeft size={16} />
        </button>
      </aside>
    );
  }

  return (
    <aside className="w-96 bg-osint-panel border-l border-osint-border flex flex-col shrink-0 overflow-hidden">
      {/* Header with tabs */}
      <div className="flex items-center border-b border-osint-border shrink-0">
        <div className="flex-1 flex">
          {TABS.map(({ key, label, icon }) => (
            <button
              key={key}
              onClick={() => setRightPanel(key)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors border-b-2 ${
                rightPanel === key
                  ? 'text-osint-accent border-osint-accent'
                  : 'text-osint-muted border-transparent hover:text-osint-text'
              }`}
            >
              {icon}
              {label}
              {key === 'details' && selectedItem && (
                <span className="w-1.5 h-1.5 rounded-full bg-osint-accent" />
              )}
            </button>
          ))}
        </div>
        <button
          onClick={() => setCollapsed(true)}
          className="p-1.5 mr-1 hover:bg-osint-bg rounded text-osint-muted"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {rightPanel === 'details' && <DetailPanel />}
        {rightPanel === 'news' && <NewsFeed />}
        {rightPanel === 'events' && <EventsPanel />}
      </div>
    </aside>
  );
}
