import { Router } from 'express';
import { queryAll } from '../db/helpers.js';

export const conflictsRouter = Router();

conflictsRouter.get('/', (req, res) => {
  const days = parseInt(req.query.days as string) || 30;
  const country = req.query.country as string;
  const limit = Math.min(parseInt(req.query.limit as string) || 500, 2000);
  const offset = parseInt(req.query.offset as string) || 0;

  let query = `SELECT * FROM conflict_events WHERE date_occurred >= datetime('now', '-${days} days')`;
  const params: unknown[] = [];

  if (country) {
    query += ' AND country = ?';
    params.push(country);
  }

  query += ' ORDER BY date_occurred DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const events = queryAll(query, params);
  res.json({ events, count: events.length });
});

conflictsRouter.get('/zones', (_req, res) => {
  // Deduplicate: count distinct event types per country, not raw article count
  // Group by country only (region is always null from GDELT)
  const zones = queryAll(`
    SELECT
      country,
      '' as region,
      COUNT(DISTINCT source_id) as event_count,
      SUM(fatalities) as total_fatalities,
      AVG(latitude) as center_lat,
      AVG(longitude) as center_lon,
      MAX(severity) as max_severity,
      AVG(severity) as avg_severity,
      MAX(date_occurred) as latest_event,
      COUNT(DISTINCT event_type) as event_types,
      GROUP_CONCAT(DISTINCT event_type) as event_type_list
    FROM conflict_events
    WHERE date_occurred >= datetime('now', '-30 days')
      AND country IS NOT NULL AND country != ''
    GROUP BY country
    ORDER BY event_count DESC
    LIMIT 100
  `);

  res.json({ zones });
});
