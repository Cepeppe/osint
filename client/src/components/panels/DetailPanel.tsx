import { useState, useEffect } from 'react';
import { useStore } from '../../store';
import type { AircraftState, SatellitePosition, ConflictZone, MilitaryBase, ShipState } from '../../types';
import { Plane, Satellite, Crosshair, Shield, Anchor, X, Image, ExternalLink } from 'lucide-react';

function useEntityImage(type: string, data: unknown) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [photoLink, setPhotoLink] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setImageUrl(null);
    setPhotoLink(null);
    if (!data) return;

    let cancelled = false;
    setLoading(true);

    async function fetchImage() {
      try {
        if (type === 'aircraft') {
          const ac = data as AircraftState;
          const res = await fetch(`/api/v1/photos/aircraft/${ac.icao24}`);
          const json = await res.json();
          if (!cancelled && json.photos?.length > 0) {
            const photo = json.photos[0];
            setImageUrl(photo.thumbnail_large?.src || photo.thumbnail?.src || null);
            setPhotoLink(photo.link || null);
          }
        } else if (type === 'satellite') {
          const sat = data as SatellitePosition;
          // Clean name for Wikipedia search
          let searchName = sat.name
            .replace(/\(.*?\)/g, '')
            .replace(/[-_]/g, ' ')
            .trim();
          // For well-known satellites, use better search terms
          if (sat.name.includes('ISS')) searchName = 'International Space Station';
          else if (sat.name.includes('TIANHE') || sat.name.includes('CSS')) searchName = 'Tiangong space station';
          else if (sat.name.includes('STARLINK')) searchName = 'Starlink satellite';
          else if (sat.name.includes('GPS')) searchName = 'GPS satellite';
          else if (sat.name.includes('HUBBLE') || sat.name === 'HST') searchName = 'Hubble Space Telescope';
          else if (sat.name.includes('LANDSAT')) searchName = 'Landsat program';
          else if (sat.name.includes('SENTINEL')) searchName = 'Copernicus Sentinel';
          else if (sat.name.includes('GOES')) searchName = 'GOES satellite';
          else if (sat.name.includes('IRIDIUM')) searchName = 'Iridium satellite constellation';

          const res = await fetch(
            `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchName + ' satellite')}&format=json&origin=*&srlimit=1`
          );
          const json = await res.json();
          const title = json.query?.search?.[0]?.title;
          if (title && !cancelled) {
            const imgRes = await fetch(
              `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=pageimages&format=json&origin=*&pithumbsize=400`
            );
            const imgJson = await imgRes.json();
            const pages = imgJson.query?.pages;
            const page = pages ? Object.values(pages)[0] as Record<string, unknown> : null;
            if (page?.thumbnail && !cancelled) {
              setImageUrl((page.thumbnail as { source: string }).source);
              setPhotoLink(`https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`);
            }
          }
        } else if (type === 'base') {
          const base = data as MilitaryBase;
          const searchName = base.name;
          const res = await fetch(
            `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchName)}&format=json&origin=*&srlimit=1`
          );
          const json = await res.json();
          const title = json.query?.search?.[0]?.title;
          if (title && !cancelled) {
            const imgRes = await fetch(
              `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=pageimages&format=json&origin=*&pithumbsize=400`
            );
            const imgJson = await imgRes.json();
            const pages = imgJson.query?.pages;
            const page = pages ? Object.values(pages)[0] as Record<string, unknown> : null;
            if (page?.thumbnail && !cancelled) {
              setImageUrl((page.thumbnail as { source: string }).source);
              setPhotoLink(`https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`);
            }
          }
        }
      } catch {
        // Silently fail
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchImage();
    return () => { cancelled = true; };
  }, [type, data]);

  return { imageUrl, photoLink, loading };
}

export function DetailPanel() {
  const { selectedItem, setSelectedItem } = useStore();

  if (!selectedItem) {
    return (
      <div className="flex items-center justify-center h-full text-osint-muted text-sm">
        <p>Click a marker on the map to view details</p>
      </div>
    );
  }

  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold capitalize flex items-center gap-2">
          {selectedItem.type === 'aircraft' && <Plane size={16} className="text-blue-400" />}
          {selectedItem.type === 'satellite' && <Satellite size={16} className="text-purple-400" />}
          {selectedItem.type === 'conflict' && <Crosshair size={16} className="text-red-400" />}
          {selectedItem.type === 'base' && <Shield size={16} className="text-amber-400" />}
          {selectedItem.type === 'ship' && <Anchor size={16} className="text-cyan-400" />}
          {selectedItem.type} Details
        </h3>
        <button
          onClick={() => setSelectedItem(null)}
          className="p-1 hover:bg-osint-bg rounded text-osint-muted"
        >
          <X size={14} />
        </button>
      </div>

      <EntityImage type={selectedItem.type} data={selectedItem.data} />

      {selectedItem.type === 'aircraft' && <AircraftDetail data={selectedItem.data as AircraftState} />}
      {selectedItem.type === 'satellite' && <SatelliteDetail data={selectedItem.data as SatellitePosition} />}
      {selectedItem.type === 'conflict' && <ConflictDetail data={selectedItem.data as ConflictZone} />}
      {selectedItem.type === 'base' && <BaseDetail data={selectedItem.data as MilitaryBase} />}
      {selectedItem.type === 'ship' && <ShipDetail data={selectedItem.data as ShipState} />}
    </div>
  );
}

function EntityImage({ type, data }: { type: string; data: unknown }) {
  const { imageUrl, photoLink, loading } = useEntityImage(type, data);

  if (type === 'conflict') return null;

  if (loading) {
    return (
      <div className="mb-3 rounded overflow-hidden bg-osint-bg/50 h-32 flex items-center justify-center">
        <div className="flex items-center gap-2 text-osint-muted text-xs">
          <Image size={14} className="animate-pulse" />
          Loading image...
        </div>
      </div>
    );
  }

  if (!imageUrl) return null;

  return (
    <div className="mb-3 rounded overflow-hidden border border-osint-border relative group">
      <img
        src={imageUrl}
        alt=""
        className="w-full h-auto max-h-48 object-cover"
        loading="lazy"
      />
      {photoLink && (
        <a
          href={photoLink}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-1 right-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <ExternalLink size={10} />
          Source
        </a>
      )}
    </div>
  );
}

function InfoRow({ label, value, className = '' }: { label: string; value: string | number | null | undefined; className?: string }) {
  if (value == null || value === '') return null;
  return (
    <div className="flex justify-between py-1 border-b border-osint-border/50">
      <span className="text-xs text-osint-muted">{label}</span>
      <span className={`text-xs font-mono ${className}`}>{value}</span>
    </div>
  );
}

function AircraftDetail({ data }: { data: AircraftState }) {
  return (
    <div className="space-y-1">
      {data.isMilitary && (
        <div className="bg-red-900/30 border border-red-800 rounded px-2 py-1 mb-2">
          <span className="text-xs font-bold text-red-400">MILITARY AIRCRAFT</span>
          {data.militaryCountry && (
            <span className="text-xs text-red-300 ml-2">({data.militaryCountry})</span>
          )}
        </div>
      )}
      <InfoRow label="ICAO24" value={data.icao24.toUpperCase()} />
      <InfoRow label="Callsign" value={data.callsign || 'N/A'} className="text-osint-accent" />
      <InfoRow label="Origin" value={data.originCountry} />
      <InfoRow label="Altitude" value={data.baroAltitude ? `${Math.round(data.baroAltitude)} m (${Math.round(data.baroAltitude * 3.281)} ft)` : 'N/A'} />
      <InfoRow label="Speed" value={data.velocity ? `${Math.round(data.velocity)} m/s (${Math.round(data.velocity * 1.944)} kts)` : 'N/A'} />
      <InfoRow label="Heading" value={data.trueTrack ? `${Math.round(data.trueTrack)}°` : 'N/A'} />
      <InfoRow label="Vertical Rate" value={data.verticalRate ? `${data.verticalRate > 0 ? '+' : ''}${Math.round(data.verticalRate)} m/s` : 'N/A'} />
      <InfoRow label="Squawk" value={data.squawk} />
      <InfoRow label="On Ground" value={data.onGround ? 'Yes' : 'No'} />
      <InfoRow label="Position" value={`${data.latitude.toFixed(4)}, ${data.longitude.toFixed(4)}`} />
    </div>
  );
}

function SatelliteDetail({ data }: { data: SatellitePosition }) {
  const orbitType =
    data.altitude < 2000 ? 'LEO' :
    data.altitude < 20000 ? 'MEO' :
    data.altitude < 36000 ? 'GEO' : 'HEO';

  return (
    <div className="space-y-1">
      <InfoRow label="Name" value={data.name} className="text-purple-400" />
      <InfoRow label="NORAD ID" value={data.noradId} />
      <InfoRow label="Category" value={data.category} />
      <InfoRow label="Country" value={data.country} />
      <InfoRow label="Orbit Type" value={orbitType} />
      <InfoRow label="Altitude" value={`${Math.round(data.altitude)} km`} />
      <InfoRow label="Velocity" value={`${data.velocity.toFixed(1)} km/s`} />
      <InfoRow label="Sub-Sat Point" value={`${data.latitude.toFixed(2)}, ${data.longitude.toFixed(2)}`} />
    </div>
  );
}

function formatEventDate(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    // Handle GDELT format: 20260317T123456Z or 20260317123456
    const cleaned = raw.replace(/[^\dT]/g, '');
    let d: Date;
    if (cleaned.length >= 14) {
      const y = cleaned.slice(0, 4), mo = cleaned.slice(4, 6), day = cleaned.slice(6, 8);
      const h = cleaned.slice(9, 11) || cleaned.slice(8, 10);
      const mi = cleaned.slice(11, 13) || cleaned.slice(10, 12);
      const s = cleaned.slice(13, 15) || cleaned.slice(12, 14);
      d = new Date(`${y}-${mo}-${day}T${h}:${mi}:${s}Z`);
    } else {
      d = new Date(raw);
    }
    if (isNaN(d.getTime())) return raw;
    return d.toISOString().replace('T', ' ').replace('.000Z', '') + ' UTC';
  } catch {
    return raw;
  }
}

function ConflictDetail({ data }: { data: ConflictZone }) {
  return (
    <div className="space-y-1">
      <InfoRow label="Country" value={data.country} className="text-red-400" />
      <InfoRow label="Region" value={data.region} />
      <InfoRow label="Reports (30d)" value={data.event_count} />
      {data.total_fatalities > 0 && (
        <InfoRow label="Fatalities" value={data.total_fatalities} className="text-red-400" />
      )}
      <InfoRow label="Max Severity" value={`${data.max_severity}/10`} />
      <InfoRow label="Latest Event" value={formatEventDate(data.latest_event)} />
    </div>
  );
}

function BaseDetail({ data }: { data: MilitaryBase }) {
  return (
    <div className="space-y-1">
      <InfoRow label="Name" value={data.name} className="text-amber-400" />
      <InfoRow label="Country" value={data.country} />
      <InfoRow label="Type" value={data.type} />
      <InfoRow label="Branch" value={data.branch} />
      <InfoRow label="Operator" value={data.operator} />
      <InfoRow label="Position" value={`${data.latitude.toFixed(4)}, ${data.longitude.toFixed(4)}`} />
    </div>
  );
}

const SHIP_TYPE_LABELS: Record<string, string> = {
  military: 'Military', cargo: 'Cargo', tanker: 'Tanker', passenger: 'Passenger',
  fishing: 'Fishing', special: 'Special/Tug', hsc: 'High Speed Craft',
  sailing: 'Sailing', other: 'Other', unknown: 'Unknown',
};

const NAV_STATUS_LABELS: Record<number, string> = {
  0: 'Under way (engine)', 1: 'At anchor', 2: 'Not under command',
  3: 'Restricted maneuverability', 4: 'Constrained by draught', 5: 'Moored',
  6: 'Aground', 7: 'Engaged in fishing', 8: 'Under way (sailing)', 14: 'AIS-SART',
};

function ShipDetail({ data }: { data: ShipState }) {
  return (
    <div className="space-y-1">
      {data.isMilitary && (
        <div className="bg-red-900/30 border border-red-800 rounded px-2 py-1 mb-2">
          <span className="text-xs font-bold text-red-400">MILITARY VESSEL</span>
        </div>
      )}
      <InfoRow label="Name" value={data.name || 'Unknown'} className="text-cyan-400" />
      <InfoRow label="MMSI" value={data.mmsi} />
      <InfoRow label="IMO" value={data.imo || undefined} />
      <InfoRow label="Call Sign" value={data.callSign} />
      <InfoRow label="Type" value={SHIP_TYPE_LABELS[data.shipCategory] || data.shipCategory} />
      <InfoRow label="Status" value={NAV_STATUS_LABELS[data.navStatus] || 'Unknown'} />
      <InfoRow label="Speed" value={data.speed ? `${data.speed.toFixed(1)} kts` : 'N/A'} />
      <InfoRow label="Heading" value={data.heading ? `${Math.round(data.heading)}°` : 'N/A'} />
      <InfoRow label="Destination" value={data.destination || 'N/A'} />
      <InfoRow label="Position" value={`${data.latitude.toFixed(4)}, ${data.longitude.toFixed(4)}`} />
    </div>
  );
}
