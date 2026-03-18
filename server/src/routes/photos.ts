import { Router } from 'express';

export const photosRouter = Router();

// Proxy planespotters API to avoid CORS
photosRouter.get('/aircraft/:icao', async (req, res) => {
  try {
    const { icao } = req.params;
    const response = await fetch(
      `https://api.planespotters.net/pub/photos/hex/${encodeURIComponent(icao)}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!response.ok) {
      res.json({ photos: [] });
      return;
    }
    const data = await response.json();
    res.json(data);
  } catch {
    res.json({ photos: [] });
  }
});
