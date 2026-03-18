export interface AircraftState {
  icao24: string;
  callsign: string;
  originCountry: string;
  latitude: number;
  longitude: number;
  baroAltitude: number | null;
  onGround: boolean;
  velocity: number | null;
  trueTrack: number | null;
  verticalRate: number | null;
  geoAltitude: number | null;
  squawk: string | null;
  isMilitary: boolean;
  militaryCountry?: string;
  militaryConfidence?: string;
  category: string;
}

export interface SatellitePosition {
  noradId: number;
  name: string;
  category: string;
  country: string;
  latitude: number;
  longitude: number;
  altitude: number;
  velocity: number;
}

export interface ConflictEvent {
  id: number;
  source: string;
  source_id: string;
  event_type: string;
  sub_type: string;
  latitude: number;
  longitude: number;
  location_name: string;
  country: string;
  region: string;
  date_occurred: string;
  actors: string;
  fatalities: number;
  description: string;
  source_url: string;
  confidence: string;
  severity: number;
}

export interface ConflictZone {
  country: string;
  region: string;
  event_count: number;
  total_fatalities: number;
  center_lat: number;
  center_lon: number;
  max_severity: number;
  avg_severity: number;
  latest_event: string;
}

export interface NewsArticle {
  id: number;
  source: string;
  title: string;
  url: string;
  published_at: string;
  summary: string;
  image_url: string;
  latitude: number | null;
  longitude: number | null;
  country: string;
  tags: string;
}

export interface MilitaryBase {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  type: string;
  branch: string;
  operator: string;
}

export interface FireHotspot {
  latitude: number;
  longitude: number;
  brightness: number;
  confidence: string;
  satellite: string;
  acqDate: string;
  frp: number;
}

export interface SeismicEvent {
  id: string;
  latitude: number;
  longitude: number;
  depth: number;
  magnitude: number;
  place: string;
  time: string;
  isUnusual: boolean;
}

export interface ShipState {
  mmsi: number;
  name: string;
  latitude: number;
  longitude: number;
  heading: number | null;
  speed: number | null;
  course: number | null;
  navStatus: number;
  shipType: number;
  destination: string;
  callSign: string;
  imo: number;
  isMilitary: boolean;
  shipCategory: string;
}

export interface FeedStatus {
  [key: string]: 'live' | 'delayed' | 'error' | 'disabled' | 'initializing';
}

export interface LayerVisibility {
  conflicts: boolean;
  aircraft: boolean;
  satellites: boolean;
  militaryBases: boolean;
  fires: boolean;
  seismic: boolean;
  news: boolean;
  ships: boolean;
}
