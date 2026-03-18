import { Router } from 'express';
import { fetchAircraftStates } from '../services/opensky.js';

export const aircraftRouter = Router();

aircraftRouter.get('/', async (req, res) => {
  try {
    const bbox = req.query.bbox
      ? (() => {
          const parts = (req.query.bbox as string).split(',').map(Number);
          if (parts.length === 4 && parts.every(p => !isNaN(p))) {
            return { south: parts[0], west: parts[1], north: parts[2], east: parts[3] };
          }
          return undefined;
        })()
      : undefined;

    const militaryOnly = req.query.military_only === 'true';
    let aircraft = await fetchAircraftStates(bbox);

    if (militaryOnly) {
      aircraft = aircraft.filter(a => a.isMilitary);
    }

    res.json({
      time: Date.now(),
      count: aircraft.length,
      militaryCount: aircraft.filter(a => a.isMilitary).length,
      states: aircraft,
    });
  } catch (error) {
    console.error('[Aircraft Route] Error:', error);
    res.status(500).json({ error: 'Failed to fetch aircraft data' });
  }
});

aircraftRouter.get('/:icao', async (req, res) => {
  try {
    const aircraft = await fetchAircraftStates();
    const match = aircraft.find(a => a.icao24 === req.params.icao.toLowerCase());

    if (!match) {
      res.status(404).json({ error: 'Aircraft not found' });
      return;
    }

    res.json(match);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch aircraft data' });
  }
});
