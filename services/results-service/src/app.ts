import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { v4 as uuidv4 } from 'uuid';
import { config } from './config';
import { checkDbHealth } from './db';
import { logger } from './logger';
import { metricsMiddleware, register } from './metrics';
import resultsRoutes from './routes/results';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.use((req, res, next) => {
    const correlationId = (req.headers['x-correlation-id'] as string) || uuidv4();
    res.setHeader('X-Correlation-ID', correlationId);
    next();
  });

  app.use(metricsMiddleware);
  app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 600, standardHeaders: true, legacyHeaders: false }));

  app.get('/health', async (_req, res) => {
    const dbOk = await checkDbHealth();
    res.status(dbOk ? 200 : 503).json({
      status: dbOk ? 'ok' : 'degraded',
      service: 'results-service',
      version: config.appVersion,
      uptimeSeconds: Math.floor(process.uptime()),
      db: dbOk ? 'connected' : 'disconnected',
    });
  });

  app.get('/metrics', async (_req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });

  app.use('/api/results', resultsRoutes);

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logger.error('Unhandled error', { err: err.message });
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
