import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // OpenSky Network (OAuth2 + Basic Auth rotation)
  opensky: {
    clientId: process.env.OPENSKY_CLIENT_ID || '',
    clientSecret: process.env.OPENSKY_CLIENT_SECRET || '',
    users: (process.env.OPENSKY_USERS || '').split(',').filter(Boolean),
    passwords: (process.env.OPENSKY_PASSWORDS || '').split(',').filter(Boolean),
    baseUrl: 'https://opensky-network.org/api',
    tokenUrl: 'https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token',
    refreshInterval: 15_000, // 15 seconds
  },

  // N2YO Satellite Tracking
  n2yo: {
    apiKey: process.env.N2YO_API_KEY || '',
    baseUrl: 'https://api.n2yo.com/rest/v1/satellite',
    refreshInterval: 10 * 60 * 1000, // 10 minutes
  },

  // NewsAPI
  newsapi: {
    apiKey: process.env.NEWSAPI_KEY || '',
    baseUrl: 'https://newsapi.org/v2',
    refreshInterval: 15 * 60 * 1000, // 15 minutes
  },

  // GDELT
  gdelt: {
    baseUrl: 'https://api.gdeltproject.org/api/v2/doc/doc',
    refreshInterval: 15 * 60 * 1000, // 15 minutes
  },

  // CelesTrak
  celestrak: {
    baseUrl: 'https://celestrak.org/NORAD/elements/gp.php',
    refreshInterval: 4 * 60 * 60 * 1000, // 4 hours
    propagationInterval: 5_000, // 5 seconds
  },

  // NASA FIRMS
  firms: {
    mapKey: process.env.FIRMS_MAP_KEY || '',
    baseUrl: 'https://firms.modaps.eosdis.nasa.gov/api/area/csv',
    refreshInterval: 30 * 60 * 1000, // 30 minutes
  },

  // ReliefWeb
  reliefweb: {
    baseUrl: 'https://api.reliefweb.int/v1',
    refreshInterval: 15 * 60 * 1000,
  },

  // USGS Earthquakes
  usgs: {
    baseUrl: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0',
    refreshInterval: 5 * 60 * 1000,
  },

  // RSS Feeds
  rss: {
    refreshInterval: 5 * 60 * 1000,
    feeds: [
      { name: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
      { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
      { name: 'Defense News', url: 'https://www.defensenews.com/arc/outboundfeeds/rss/?outputType=xml' },
      { name: 'The War Zone', url: 'https://www.thedrive.com/the-war-zone/feed' },
    ],
  },

  // Database
  db: {
    path: path.resolve(__dirname, '../data/osint.db'),
  },
};
