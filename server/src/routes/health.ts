import { Router } from 'express';
import { getServiceStatuses } from '../services/scheduler.js';
import { getClientCount } from '../ws/index.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  const statuses = getServiceStatuses();
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    wsClients: getClientCount(),
    services: Object.fromEntries(statuses.map(s => [s.name, {
      status: s.status,
      lastUpdate: s.lastUpdate,
      error: s.error,
    }])),
  });
});
