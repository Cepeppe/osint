import { useEffect, useRef } from 'react';
import { useStore } from '../store';
import type { AircraftState, SatellitePosition, SeismicEvent, ShipState, FeedStatus } from '../types';

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>();
  const { setAircraft, setSatellites, setSeismicEvents, setShips, setFeedStatus } = useStore();

  useEffect(() => {
    let attempt = 0;

    function connect() {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[WS] Connected');
        attempt = 0;
        // Expose WS for viewport updates from MapView
        (window as unknown as { __osintWs?: WebSocket }).__osintWs = ws;
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          switch (msg.type) {
            case 'aircraft_update':
              setAircraft(msg.data as AircraftState[]);
              break;
            case 'satellite_positions':
              setSatellites(msg.data as SatellitePosition[]);
              break;
            case 'seismic_update':
              setSeismicEvents(msg.data as SeismicEvent[]);
              break;
            case 'ship_update':
              setShips(msg.data as ShipState[]);
              break;
            case 'feed_status':
              setFeedStatus(msg.data as FeedStatus);
              break;
          }
        } catch {
          // ignore parse errors
        }
      };

      ws.onclose = () => {
        console.log('[WS] Disconnected');
        attempt++;
        const delay = Math.min(1000 * Math.pow(2, attempt), 30000);
        reconnectTimer.current = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connect();

    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [setAircraft, setSatellites, setSeismicEvents, setShips, setFeedStatus]);

  return wsRef;
}
