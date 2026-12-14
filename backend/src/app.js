import express from 'express';
import cors from 'cors';
import { corsOptions } from './config/cors.js';
import { apiRoutes } from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

/** Builds the Express app. Kept separate from the HTTP server so tests can reuse it. */
export function createApp({ roomManager }) {
  const app = express();

  app.disable('x-powered-by'); // do not advertise Express
  app.set('trust proxy', 1); // correct client IPs behind Render/Vercel proxies
  app.use(cors(corsOptions));
  app.use(express.json({ limit: '10kb' }));

  app.get('/', (_req, res) => res.json({ name: 'CodeSync API', status: 'ok' }));
  app.use('/api', apiRoutes({ roomManager }));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
