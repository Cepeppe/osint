import { Router } from 'express';
import { propagateSatellites, computeGroundTrack } from '../services/celestrak.js';
import { queryOne } from '../db/helpers.js';

export const satellitesRouter = Router();

satellitesRouter.get('/', (req, res) => {
  const category = req.query.category as string;
  const limit = Math.min(parseInt(req.query.limit as string) || 300, 1000);

  let positions = propagateSatellites(limit);

  if (category) {
    positions = positions.filter(s => s.category === category);
  }

  res.json({ count: positions.length, positions });
});

satellitesRouter.get('/:noradId', (req, res) => {
  const noradId = parseInt(req.params.noradId);
  if (isNaN(noradId)) {
    res.status(400).json({ error: 'Invalid NORAD ID' });
    return;
  }

  const sat = queryOne('SELECT * FROM satellites WHERE norad_id = ?', [noradId]);
  if (!sat) {
    res.status(404).json({ error: 'Satellite not found' });
    return;
  }

  const positions = propagateSatellites(1000);
  const currentPos = positions.find(p => p.noradId === noradId);

  res.json({ ...sat, currentPosition: currentPos || null });
});

satellitesRouter.get('/:noradId/track', (req, res) => {
  const noradId = parseInt(req.params.noradId);
  const minutes = Math.min(parseInt(req.query.minutes as string) || 90, 180);

  if (isNaN(noradId)) {
    res.status(400).json({ error: 'Invalid NORAD ID' });
    return;
  }

  const track = computeGroundTrack(noradId, minutes);
  res.json({ noradId, minutes, points: track });
});
