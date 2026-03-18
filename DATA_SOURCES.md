# Data Sources

All data sources used by the OSINT Global Conflict Intelligence Dashboard. **All sources are free.**

| # | Source Name | URL | Data Provided | Auth Required? | How to Get Access | Rate Limits | Notes |
|---|------------|-----|---------------|----------------|-------------------|-------------|-------|
| 1 | OpenSky Network | https://opensky-network.org | Live aircraft positions (ADS-B) | Optional (free account for better limits) | Register at https://opensky-network.org/index.php/login | Anonymous: 10 req/10s; Auth: 4 req/s | Best free ADS-B source. Positions update every ~10s |
| 2 | CelesTrak | https://celestrak.org | Satellite TLE orbital data | No | Public access | Reasonable use policy | Updated multiple times/day. Free GP data in JSON/TLE |
| 3 | ACLED | https://acleddata.com | Conflict events worldwide | Yes — free API key | Register at https://developer.acleddata.com/ | Varies by plan | May require research/org affiliation. Excellent conflict data |
| 4 | GDELT Project | https://www.gdeltproject.org | Global event database, news geo-tagging | No | Public access | No strict limits (be reasonable) | DOC API and GKG API. Massive dataset, updated every 15 min |
| 5 | ReliefWeb | https://reliefweb.int | UN humanitarian/conflict reports | No | Public API at https://api.reliefweb.int/v1 | No strict limits | High-quality curated conflict/disaster reports |
| 6 | NASA FIRMS | https://firms.modaps.eosdis.nasa.gov | Active fire/thermal hotspot detections | Yes — free MAP_KEY | Register at https://earthdata.nasa.gov/ | 10 requests/minute | Excellent for detecting strikes, explosions, fires |
| 7 | USGS Earthquake API | https://earthquake.usgs.gov | Real-time earthquake/seismic data | No | Public access | No strict limits | Useful for nuclear test detection (unusual seismic events) |
| 8 | RSS Feeds | Various (Reuters, BBC, Al Jazeera, AP) | News articles | No | Public RSS feeds | N/A | Aggregated via rss-parser. No API key needed |
| 9 | CartoDB Basemaps | https://carto.com/basemaps | Dark map tiles | No | Public access | Fair use | Dark Matter tiles for operational aesthetic |
| 10 | Overpass/OSM | https://overpass-api.de | Military base locations | No | Public access | Fair use | Query OpenStreetMap for military=* tagged facilities |

## Source Details

### OpenSky Network
- **Endpoint**: `https://opensky-network.org/api/states/all`
- **Data**: ICAO24 address, callsign, origin country, position, altitude, velocity, heading, vertical rate, squawk
- **Update frequency**: Every 10 seconds
- **Bounding box queries**: Supported via `lamin`, `lomin`, `lamax`, `lomax` params
- **Attribution**: Required — "Data provided by The OpenSky Network"

### CelesTrak
- **Endpoint**: `https://celestrak.org/NORAD/elements/gp.php`
- **Data**: TLE (Two-Line Element) sets for satellite orbit prediction
- **Categories**: `military`, `gps-ops`, `glo-ops`, `galileo`, `beidou`, `resource`, `active`, `stations`
- **Format**: JSON, TLE, CSV, XML
- **Attribution**: "Data courtesy of CelesTrak"

### ACLED
- **Endpoint**: `https://api.acleddata.com/acled/read`
- **Data**: Individual conflict events with coordinates, actors, fatalities, event types
- **Coverage**: Global, updated weekly
- **Note**: If access is restricted, GDELT serves as fallback

### GDELT
- **DOC API**: `https://api.gdeltproject.org/api/v2/doc/doc`
- **GKG API**: `https://api.gdeltproject.org/api/v2/doc/doc?query=conflict&mode=artlist&format=json`
- **Data**: News articles with geo-coordinates, themes, tone scores
- **Update frequency**: Every 15 minutes

### NASA FIRMS
- **Endpoint**: `https://firms.modaps.eosdis.nasa.gov/api/area/csv/{MAP_KEY}/VIIRS_SNPP_NRT/world/1`
- **Data**: Active fire detections (lat, lon, brightness, confidence, satellite, timestamp)
- **Instruments**: VIIRS (375m resolution), MODIS (1km resolution)
- **Use case**: Independent verification of strike locations via thermal anomalies

### Military Bases
- **Source**: OpenStreetMap via Overpass API
- **Query**: `military=*` tagged nodes/ways/relations
- **Data**: Name, type (airfield, base, range, etc.), coordinates
- **Note**: Coverage varies by region. Supplemented with curated static dataset of major known bases

## Limitations

1. **Aircraft tracking**: Only shows aircraft with active ADS-B transponders. Military aircraft frequently disable transponders or use encrypted modes.
2. **Satellite imagery**: Free imagery (Sentinel-2: 10m, Landsat: 30m) has limited resolution. Cannot identify individual vehicles or small structures.
3. **Conflict data**: ACLED has ~1 week latency. GDELT is faster but noisier. Neither provides truly real-time tactical intelligence.
4. **Naval tracking**: AIS data from free sources is very limited. Military vessels typically disable AIS. Not included in v1.
5. **Military base data**: Based on publicly available information. May be incomplete or outdated.
