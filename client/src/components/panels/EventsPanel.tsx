import { useEffect, useState } from 'react';
import { useStore } from '../../store';
import type { ConflictEvent } from '../../types';
import { MapPin } from 'lucide-react';

export function EventsPanel() {
  const [events, setEvents] = useState<ConflictEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const { setMapView, setSelectedItem } = useStore();

  useEffect(() => {
    async function fetchEvents() {
      try {
        const res = await fetch('/api/v1/events?limit=100');
        const data = await res.json();
        setEvents(data.events);
      } catch (err) {
        console.error('[Events] Fetch error:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchEvents();
    const interval = setInterval(fetchEvents, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="p-4 text-sm text-osint-muted">Loading events...</div>;
  }

  if (events.length === 0) {
    return (
      <div className="p-4 text-sm text-osint-muted">
        No conflict events recorded yet. Data will appear once ACLED/GDELT sources are fetched.
      </div>
    );
  }

  return (
    <div className="divide-y divide-osint-border/50">
      {events.map((event) => (
        <button
          key={event.id}
          onClick={() => {
            setMapView([event.latitude, event.longitude], 8);
            setSelectedItem({ type: 'event', data: event });
          }}
          className="w-full text-left p-3 hover:bg-osint-bg/50 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                  event.event_type === 'battle' ? 'bg-red-900/50 text-red-300' :
                  event.event_type === 'explosion' ? 'bg-orange-900/50 text-orange-300' :
                  'bg-gray-800 text-gray-300'
                }`}>
                  {event.event_type || 'event'}
                </span>
                {event.fatalities > 0 && (
                  <span className="text-[10px] text-red-400">{event.fatalities} casualties</span>
                )}
              </div>
              <p className="text-xs text-osint-text line-clamp-2">
                {event.description || event.location_name || 'No description'}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <MapPin size={10} className="text-osint-muted" />
                <span className="text-[10px] text-osint-muted">
                  {event.country}{event.location_name ? ` - ${event.location_name}` : ''}
                </span>
              </div>
            </div>
            <span className="text-[10px] text-osint-muted whitespace-nowrap">
              {event.date_occurred?.slice(0, 10)}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}
