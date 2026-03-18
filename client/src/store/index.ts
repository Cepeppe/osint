import { create } from 'zustand';
import type {
  AircraftState,
  SatellitePosition,
  ConflictZone,
  ConflictEvent,
  NewsArticle,
  MilitaryBase,
  FireHotspot,
  SeismicEvent,
  ShipState,
  FeedStatus,
  LayerVisibility,
} from '../types';

interface SelectedItem {
  type: 'aircraft' | 'satellite' | 'conflict' | 'event' | 'base' | 'news' | 'ship';
  data: unknown;
}

interface AppState {
  // Map
  mapCenter: [number, number];
  mapZoom: number;
  mapStyle: 'dark' | 'satellite' | 'streets' | 'topo';
  setMapView: (center: [number, number], zoom: number) => void;
  setMapStyle: (style: 'dark' | 'satellite' | 'streets' | 'topo') => void;

  // Layers
  layers: LayerVisibility;
  toggleLayer: (layer: keyof LayerVisibility) => void;

  // Aircraft
  aircraft: Map<string, AircraftState>;
  setAircraft: (states: AircraftState[]) => void;

  // Satellites
  satellites: SatellitePosition[];
  setSatellites: (positions: SatellitePosition[]) => void;

  // Conflicts
  conflictZones: ConflictZone[];
  conflictEvents: ConflictEvent[];
  setConflictZones: (zones: ConflictZone[]) => void;
  setConflictEvents: (events: ConflictEvent[]) => void;

  // News
  news: NewsArticle[];
  setNews: (articles: NewsArticle[]) => void;

  // Military bases
  militaryBases: MilitaryBase[];
  setMilitaryBases: (bases: MilitaryBase[]) => void;

  // Ships
  ships: ShipState[];
  setShips: (ships: ShipState[]) => void;

  // Fires
  fires: FireHotspot[];
  setFires: (hotspots: FireHotspot[]) => void;

  // Seismic
  seismicEvents: SeismicEvent[];
  setSeismicEvents: (events: SeismicEvent[]) => void;

  // Feed status
  feedStatus: FeedStatus;
  setFeedStatus: (status: FeedStatus) => void;

  // Selection
  selectedItem: SelectedItem | null;
  setSelectedItem: (item: SelectedItem | null) => void;

  // Right sidebar
  rightPanel: 'details' | 'news' | 'events';
  setRightPanel: (panel: 'details' | 'news' | 'events') => void;

  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

export const useStore = create<AppState>((set) => ({
  // Map
  mapCenter: [20, 0],
  mapZoom: 3,
  mapStyle: 'dark',
  setMapView: (center, zoom) => set({ mapCenter: center, mapZoom: zoom }),
  setMapStyle: (style) => set({ mapStyle: style }),

  // Layers
  layers: {
    conflicts: true,
    aircraft: false,
    satellites: false,
    militaryBases: true,
    fires: false,
    seismic: false,
    news: false,
    ships: false,
  },
  toggleLayer: (layer) =>
    set((state) => ({
      layers: { ...state.layers, [layer]: !state.layers[layer] },
    })),

  // Aircraft
  aircraft: new Map(),
  setAircraft: (states) =>
    set(() => {
      const map = new Map<string, AircraftState>();
      for (const s of states) map.set(s.icao24, s);
      return { aircraft: map };
    }),

  // Satellites
  satellites: [],
  setSatellites: (positions) => set({ satellites: positions }),

  // Conflicts
  conflictZones: [],
  conflictEvents: [],
  setConflictZones: (zones) => set({ conflictZones: zones }),
  setConflictEvents: (events) => set({ conflictEvents: events }),

  // News
  news: [],
  setNews: (articles) => set({ news: articles }),

  // Military bases
  militaryBases: [],
  setMilitaryBases: (bases) => set({ militaryBases: bases }),

  // Ships
  ships: [],
  setShips: (ships) => set({ ships }),

  // Fires
  fires: [],
  setFires: (hotspots) => set({ fires: hotspots }),

  // Seismic
  seismicEvents: [],
  setSeismicEvents: (events) => set({ seismicEvents: events }),

  // Feed status
  feedStatus: {},
  setFeedStatus: (status) => set({ feedStatus: status }),

  // Selection
  selectedItem: null,
  setSelectedItem: (item) => set({ selectedItem: item, rightPanel: item ? 'details' : 'news' }),

  // Right panel
  rightPanel: 'news',
  setRightPanel: (panel) => set({ rightPanel: panel }),

  // Search
  searchQuery: '',
  setSearchQuery: (query) => set({ searchQuery: query }),
}));
