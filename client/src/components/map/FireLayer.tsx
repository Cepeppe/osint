import { useEffect, useState } from 'react';
import { CircleMarker, Tooltip } from 'react-leaflet';
import type { FireHotspot } from '../../types';

export function FireLayer() {
  const [fires, setFires] = useState<FireHotspot[]>([]);

  useEffect(() => {
    async function fetchFires() {
      try {
        const res = await fetch('/api/v1/fires');
        const data = await res.json();
        setFires(
          (data.hotspots || []).map((h: Record<string, unknown>) => ({
            latitude: h.latitude as number,
            longitude: h.longitude as number,
            brightness: (h.brightness as number) || 0,
            confidence: (h.confidence as string) || '',
            satellite: (h.satellite as string) || '',
            acqDate: (h.acq_date as string) || (h.acqDate as string) || '',
            frp: (h.frp as number) || 0,
          })),
        );
      } catch (err) {
        console.error('[Fires] Fetch error:', err);
      }
    }

    fetchFires();
    const interval = setInterval(fetchFires, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      {fires.slice(0, 3000).map((fire, i) => (
        <CircleMarker
          key={`fire-${i}`}
          center={[fire.latitude, fire.longitude]}
          radius={Math.max(2, Math.min(6, fire.frp / 50))}
          pathOptions={{
            color: '#ff6600',
            fillColor: fire.brightness > 350 ? '#ff0000' : '#ff6600',
            fillOpacity: 0.6,
            weight: 0,
          }}
        >
          <Tooltip
            className="!bg-osint-panel !text-osint-text !border-osint-border !text-xs !px-2 !py-1 !rounded"
          >
            <div>
              <strong>Fire Hotspot</strong>
              <br />
              <span className="text-osint-muted">
                FRP: {fire.frp?.toFixed(1)} MW | {fire.confidence} conf
                <br />
                {fire.acqDate} | {fire.satellite}
              </span>
            </div>
          </Tooltip>
        </CircleMarker>
      ))}
    </>
  );
}
