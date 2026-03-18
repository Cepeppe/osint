import { Router } from 'express';
import { getMilitaryBases } from '../services/militaryBases.js';

export const basesRouter = Router();

basesRouter.get('/', (req, res) => {
  const country = req.query.country as string;
  const type = req.query.type as string;

  let bases = getMilitaryBases();

  if (country) {
    bases = bases.filter(b => b.country.includes(country.toUpperCase()));
  }
  if (type) {
    bases = bases.filter(b => b.type.includes(type.toLowerCase()));
  }

  res.json({ bases, count: bases.length });
});
