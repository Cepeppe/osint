import { useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, useMap, ZoomControl } from 'react-leaflet';
import { useStore } from '../../store';
import { AircraftLayer } from './AircraftLayer';
import { SatelliteLayer } from './SatelliteLayer';
import { ConflictLayer } from './ConflictLayer';
import { MilitaryBasesLayer } from './MilitaryBasesLayer';
import { FireLayer } from './FireLayer';
import { ShipsLayer } from './ShipsLayer';
import { MapLegend } from './MapLegend';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';

const TILE_LAYERS: Record<string, { url: string; attribution: string; maxZoom: number }> = {
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; <a href="https://www.openstreetmap.org/">OSM</a>',
    maxZoom: 20,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, Maxar, Earthstar',
    maxZoom: 19,
  },
  streets: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>',
    maxZoom: 19,
  },
  topo: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
    maxZoom: 17,
  },
};

// Send viewport bounds to WebSocket for server-side filtering
function sendViewport(bounds: L.LatLngBounds) {
  // Find the WebSocket connection
  const ws = (window as unknown as { __osintWs?: WebSocket }).__osintWs;
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: 'set_viewport',
      data: {
        south: bounds.getSouth(),
        west: bounds.getWest(),
        north: bounds.getNorth(),
        east: bounds.getEast(),
      },
    }));
  }
}

function MapSync() {
  const map = useMap();
  const { mapCenter, mapZoom } = useStore();
  const lastCenter = useRef(mapCenter);
  const lastZoom = useRef(mapZoom);

  // Send viewport on initial load and on every move
  const updateViewport = useCallback(() => {
    const bounds = map.getBounds();
    sendViewport(bounds);
  }, [map]);

  useEffect(() => {
    if (
      mapCenter[0] !== lastCenter.current[0] ||
      mapCenter[1] !== lastCenter.current[1] ||
      mapZoom !== lastZoom.current
    ) {
      map.flyTo(mapCenter, mapZoom, { duration: 1.5 });
      lastCenter.current = mapCenter;
      lastZoom.current = mapZoom;
    }
  }, [map, mapCenter, mapZoom]);

  useEffect(() => {
    const handler = () => {
      const center = map.getCenter();
      lastCenter.current = [center.lat, center.lng];
      lastZoom.current = map.getZoom();
      updateViewport();
    };
    map.on('moveend', handler);
    // Send initial viewport
    updateViewport();
    return () => { map.off('moveend', handler); };
  }, [map, updateViewport]);

  return null;
}

export function MapView() {
  const { layers, mapStyle } = useStore();
  const tile = TILE_LAYERS[mapStyle] || TILE_LAYERS.dark;

  return (
    <div className="relative h-full w-full">
    <MapLegend />
    <MapContainer
      center={[20, 0]}
      zoom={3}
      zoomControl={false}
      className="h-full w-full"
      preferCanvas={true}
      minZoom={2}
      maxZoom={18}
      worldCopyJump={true}
    >
      <TileLayer
        key={mapStyle}
        attribution={tile.attribution}
        url={tile.url}
        subdomains={mapStyle === 'dark' ? 'abcd' : 'abc'}
        maxZoom={tile.maxZoom}
      />
      <ZoomControl position="bottomright" />
      <MapSync />

      {layers.conflicts && <ConflictLayer />}
      {layers.aircraft && <AircraftLayer />}
      {layers.satellites && <SatelliteLayer />}
      {layers.militaryBases && <MilitaryBasesLayer />}
      {layers.fires && <FireLayer />}
      {layers.ships && <ShipsLayer />}
    </MapContainer>
    </div>
  );
}
