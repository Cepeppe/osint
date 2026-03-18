import { Router } from 'express';
import { queryAll, queryOne } from '../db/helpers.js';

export const eventsRouter = Router();

eventsRouter.get('/', (req, res) => {
  const days = parseInt(req.query.days as string) || 7;
  const type = req.query.type as string;
  const country = req.query.country as string;
  const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);
  const offset = parseInt(req.query.offset as string) || 0;

  let query = `SELECT * FROM conflict_events WHERE date_occurred >= datetime('now', '-${days} days')`;
  const params: unknown[] = [];

  if (type) {
    query += ' AND event_type = ?';
    params.push(type);
  }
  if (country) {
    query += ' AND country = ?';
    params.push(country);
  }

  query += ' ORDER BY date_occurred DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const events = queryAll(query, params);
  const total = queryOne(`SELECT COUNT(*) as total FROM conflict_events WHERE date_occurred >= datetime('now', '-${days} days')`);

  res.json({ events, count: events.length, total: (total?.total as number) || 0 });
});
