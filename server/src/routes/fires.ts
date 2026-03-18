import { Router } from 'express';
import { queryAll } from '../db/helpers.js';
import { fetchFIRMSData } from '../services/firms.js';

export const firesRouter = Router();

firesRouter.get('/', async (_req, res) => {
  try {
    let hotspots = await fetchFIRMSData();

    if (hotspots.length === 0) {
      const dbResults = queryAll(
        `SELECT * FROM fire_hotspots WHERE acq_date >= date('now', '-1 days') ORDER BY acq_date DESC, acq_time DESC LIMIT 5000`,
      );
      res.json({ hotspots: dbResults, count: dbResults.length, source: 'cache' });
      return;
    }

    res.json({ hotspots, count: hotspots.length, source: 'live' });
  } catch {
    res.status(500).json({ error: 'Failed to fetch fire data' });
  }
});
