import { CircleMarker, Tooltip } from 'react-leaflet';
import { useStore } from '../../store';

// Severity controls opacity/size but color is always red
function severityOpacity(severity: number): number {
  if (severity >= 7) return 0.4;
  if (severity >= 4) return 0.3;
  return 0.2;
}

export function ConflictLayer() {
  const { conflictZones, setSelectedItem, setRightPanel, setMapView } = useStore();

  return (
    <>
      {conflictZones.map((zone, i) => {
        const severity = zone.avg_severity || zone.max_severity || 1;
        const color = '#ef4444'; // always red
        const opacity = severityOpacity(severity);
        const radius = Math.max(8, Math.min(30, Math.sqrt(zone.event_count) * 4));

        return (
          <CircleMarker
            key={`${zone.country}-${zone.region}-${i}`}
            center={[zone.center_lat, zone.center_lon]}
            radius={radius}
            pathOptions={{
              color: color,
              fillColor: color,
              fillOpacity: opacity,
              weight: 2,
              dashArray: '4 4',
            }}
            eventHandlers={{
              click: () => {
                setSelectedItem({ type: 'conflict', data: zone });
                setRightPanel('details');
                setMapView([zone.center_lat, zone.center_lon], 6);
              },
            }}
          >
            <Tooltip
              direction="top"
              offset={[0, -radius]}
              className="!bg-osint-panel !text-osint-text !border-osint-border !text-xs !px-2 !py-1 !rounded"
            >
              <div>
                <strong style={{ color }}>{zone.country}</strong>
                {zone.region && <span> - {zone.region}</span>}
                <br />
                <span className="text-osint-muted">
                  {zone.event_count} reports{zone.total_fatalities > 0 ? ` | ${zone.total_fatalities} fatalities` : ''}
                </span>
              </div>
            </Tooltip>
          </CircleMarker>
        );
      })}
    </>
  );
}
