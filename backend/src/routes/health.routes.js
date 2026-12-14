import { Router } from 'express';

export function healthRoutes() {
  const router = Router();
  // Deliberately minimal: no versions, memory or room counts.
  router.get('/', (_req, res) => res.json({ status: 'ok' }));
  return router;
}
