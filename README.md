# OSINT Global Conflict Intelligence Dashboard

A web-based Open Source Intelligence dashboard focused on global military conflicts and geopolitical situational awareness. Aggregates, correlates, and visualizes open-source intelligence data in real time on an interactive world map.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Client (React + TS)                   │
│  ┌──────────┐  ┌────────────────┐  ┌──────────────────┐ │
│  │Left Panel│  │   Leaflet Map   │  │  Right Panel     │ │
│  │- Layers  │  │  - Aircraft     │  │  - Details       │ │
│  │- Filters │  │  - Satellites   │  │  - News Feed     │ │
│  │- Conflict│  │  - Conflicts    │  │  - Events Log    │ │
│  │  Index   │  │  - Mil. Bases   │  │                  │ │
│  │          │  │  - Fire Hotspots│  │                  │ │
│  └──────────┘  └────────────────┘  └──────────────────┘ │
│  ┌──────────────────────────────────────────────────────┐│
│  │              Status Bar (feed health)                ││
│  └──────────────────────────────────────────────────────┘│
└──────────────────┬──────────────────────────────────────┘
                   │ HTTP + WebSocket
┌──────────────────▼──────────────────────────────────────┐
│               Server (Node.js + Express)                 │
│  ┌───────────────────────────────────────────────────┐  │
│  │                 API Routes                         │  │
│  │  /conflicts  /aircraft  /satellites  /news         │  │
│  │  /events     /fires     /bases       /health       │  │
│  └───────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────┐  │
│  │              Data Services (Scheduled)             │  │
│  │  OpenSky  GDELT  CelesTrak  RSS  FIRMS  USGS      │  │
│  │  ReliefWeb  MilitaryBases                          │  │
│  └───────────────────────────────────────────────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  WebSocket    │  │   SQLite DB   │  │ Memory Cache │  │
│  │  Broadcaster  │  │  (persistent) │  │  (TTL-based) │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└──────────────────────────────────────────────────────────┘
                   │
    ┌──────────────┼──────────────────────┐
    ▼              ▼                      ▼
 OpenSky       CelesTrak              GDELT
 (Aircraft)    (Satellites)         (News/Events)
    ▼              ▼                      ▼
  FIRMS         ReliefWeb              RSS Feeds
 (Fires)       (Reports)           (Reuters, BBC...)
    ▼
   USGS
 (Seismic)
```

## Features

### Core Features
- **Interactive World Map** — Dark-themed Leaflet map with multiple data layers
- **Aircraft Tracking** — Real-time ADS-B data from OpenSky Network with military aircraft detection
- **Satellite Tracking** — Orbital position computation from CelesTrak TLE data (SGP4)
- **Conflict Zones** — Event aggregation from GDELT/ACLED with severity-based visualization
- **Military Bases** — 70+ curated major military installations worldwide
- **Fire Hotspots** — NASA FIRMS thermal anomaly detection (useful for strike verification)
- **Seismic Events** — USGS earthquake data (useful for detecting unusual events)
- **News Feed** — Aggregated from GDELT, ReliefWeb, RSS (Reuters, BBC, Al Jazeera, AP)
- **WebSocket Real-Time Updates** — Aircraft and satellite positions push to connected clients

### Military Intelligence Features
- Military ICAO hex range detection (US, UK, FR, DE, RU, CN, IL, TR, etc.)
- Military callsign prefix recognition (RCH, FORTE, DOOM, NATO, etc.)
- Military aircraft type classification (C-17, KC-135, F-16, Su-34, etc.)
- Pulsing red markers for identified military aircraft
- Curated military base locations with type-specific icons

### UI Features
- Dark operational theme
- Collapsible left sidebar with layer toggles and conflict index
- Collapsible right sidebar with detail panels, news feed, and event log
- Status bar showing feed health for each data source
- Click-to-inspect any marker with full details

## Quick Start

### Development Mode

1. **Clone and install dependencies:**

```bash
cd osint

# Install server dependencies
cd server && npm install && cd ..

# Install client dependencies
cd client && npm install && cd ..
```

2. **Configure environment:**

```bash
cp .env.example .env
# Edit .env with your API keys (see DATA_SOURCES.md for registration links)
```

3. **Start the server:**

```bash
cd server && npm run dev
```

4. **Start the client (in a new terminal):**

```bash
cd client && npm run dev
```

5. **Open** `http://localhost:5173` in your browser.

### Docker Deployment

```bash
cp .env.example .env
# Edit .env with your API keys

docker-compose up --build
```

Open `http://localhost:8080`.

## Environment Variables

| Variable | Required? | Description |
|----------|-----------|-------------|
| `PORT` | No (default: 3001) | Server port |
| `OPENSKY_USERNAME` | Recommended | OpenSky Network username (better rate limits) |
| `OPENSKY_PASSWORD` | Recommended | OpenSky Network password |
| `ACLED_API_KEY` | Optional | ACLED conflict data API key |
| `ACLED_EMAIL` | Optional | ACLED account email |
| `FIRMS_MAP_KEY` | Optional | NASA FIRMS fire data key |
| `NEWSAPI_KEY` | Optional | NewsAPI.org key (not used in v1) |
| `N2YO_API_KEY` | Optional | N2YO satellite API key (not used in v1) |

**Note:** The dashboard works without any API keys — it uses GDELT (no key), CelesTrak (no key), RSS feeds (no key), USGS (no key), and ReliefWeb (no key) by default. API keys enable additional data sources and better rate limits.

## Data Sources

See [DATA_SOURCES.md](DATA_SOURCES.md) for the complete list of data sources, including registration links, rate limits, and attribution requirements.

## Limitations

1. **Aircraft tracking** only shows aircraft with active ADS-B transponders. Military aircraft frequently disable transponders.
2. **No naval tracking** in v1 — free AIS data sources require contributing a receiver station.
3. **Conflict data** has ~1 week latency (ACLED) or is noisy (GDELT). Not real-time tactical intelligence.
4. **Satellite imagery** integration (before/after) is not included in v1 due to API complexity.
5. **Military base data** is based on publicly available information and may be incomplete.
6. **Free satellite imagery** (Sentinel-2: 10m, Landsat: 30m) has limited resolution.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Leaflet, Zustand
- **Backend:** Node.js, Express, WebSocket (ws), SQLite (better-sqlite3)
- **Deployment:** Docker Compose

## Attribution

- Aircraft data: The OpenSky Network (https://opensky-network.org)
- Satellite data: CelesTrak (https://celestrak.org)
- Map tiles: CARTO (https://carto.com)
- Conflict data: GDELT Project (https://gdeltproject.org), ACLED (https://acleddata.com)
- Fire data: NASA FIRMS (https://firms.modaps.eosdis.nasa.gov)
- News: ReliefWeb (https://reliefweb.int), RSS feeds from Reuters, BBC, Al Jazeera, AP News
- Seismic data: USGS (https://earthquake.usgs.gov)
