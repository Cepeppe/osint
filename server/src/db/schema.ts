import type { Database } from 'sql.js';

export function initializeDatabase(db: Database): void {
  db.run('PRAGMA journal_mode = WAL');
  db.run('PRAGMA foreign_keys = ON');

  const statements = [
    `CREATE TABLE IF NOT EXISTS conflict_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      source_id TEXT,
      event_type TEXT,
      sub_type TEXT,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      location_name TEXT,
      country TEXT,
      region TEXT,
      date_occurred TEXT,
      date_ingested TEXT DEFAULT (datetime('now')),
      actors TEXT,
      fatalities INTEGER DEFAULT 0,
      description TEXT,
      source_url TEXT,
      confidence TEXT DEFAULT 'unconfirmed',
      severity INTEGER DEFAULT 0,
      raw_data TEXT
    )`,
    `CREATE INDEX IF NOT EXISTS idx_conflict_geo ON conflict_events(latitude, longitude)`,
    `CREATE INDEX IF NOT EXISTS idx_conflict_date ON conflict_events(date_occurred)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_conflict_dedup ON conflict_events(source, source_id)`,

    `CREATE TABLE IF NOT EXISTS api_cache (
      cache_key TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      fetched_at TEXT DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL
    )`,

    `CREATE TABLE IF NOT EXISTS news_articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      title TEXT NOT NULL,
      url TEXT UNIQUE,
      published_at TEXT,
      ingested_at TEXT DEFAULT (datetime('now')),
      summary TEXT,
      image_url TEXT,
      latitude REAL,
      longitude REAL,
      country TEXT,
      tags TEXT
    )`,
    `CREATE INDEX IF NOT EXISTS idx_news_date ON news_articles(published_at)`,

    `CREATE TABLE IF NOT EXISTS military_bases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      country TEXT,
      type TEXT,
      branch TEXT,
      operator TEXT,
      source TEXT DEFAULT 'static'
    )`,
    `CREATE INDEX IF NOT EXISTS idx_bases_geo ON military_bases(latitude, longitude)`,

    `CREATE TABLE IF NOT EXISTS satellites (
      norad_id INTEGER PRIMARY KEY,
      name TEXT,
      intl_designator TEXT,
      category TEXT,
      country TEXT,
      tle_line1 TEXT,
      tle_line2 TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    )`,

    `CREATE TABLE IF NOT EXISTS fire_hotspots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      brightness REAL,
      confidence TEXT,
      satellite TEXT,
      instrument TEXT,
      acq_date TEXT,
      acq_time TEXT,
      frp REAL,
      ingested_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE INDEX IF NOT EXISTS idx_fires_geo ON fire_hotspots(latitude, longitude)`,
    `CREATE INDEX IF NOT EXISTS idx_fires_date ON fire_hotspots(acq_date)`,
  ];

  for (const sql of statements) {
    try {
      db.run(sql);
    } catch (err) {
      // Index/table may already exist
    }
  }
}
