import { Router } from 'express';
import { fetchShipPositions } from '../services/ships.js';

export const shipsRouter = Router();

shipsRouter.get('/', async (req, res) => {
  try {
    const militaryOnly = req.query.military_only === 'true';
    let ships = await fetchShipPositions();

    if (militaryOnly) {
      ships = ships.filter(s => s.isMilitary);
    }

    res.json({
      time: Date.now(),
      count: ships.length,
      militaryCount: ships.filter(s => s.isMilitary).length,
      states: ships,
    });
  } catch (error) {
    console.error('[Ships Route] Error:', error);
    res.status(500).json({ error: 'Failed to fetch ship data' });
  }
});
