import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { v4 as uuidv4 } from 'uuid';
import { config } from './config';
import { checkDbHealth } from './db';
import { logger } from './logger';
import { metricsMiddleware, register } from './metrics';
import { AuthenticatedRequest } from './middleware/auth';
import userRoutes from './routes/users';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.use((req: AuthenticatedRequest, res, next) => {
    const correlationId = (req.headers['x-correlation-id'] as string) || uuidv4();
    req.correlationId = correlationId;
    res.setHeader('X-Correlation-ID', correlationId);
    next();
  });

  app.use(metricsMiddleware);

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', limiter);

  app.get('/health', async (_req, res) => {
    const dbOk = await checkDbHealth();
    res.status(dbOk ? 200 : 503).json({
      status: dbOk ? 'ok' : 'degraded',
      service: 'user-service',
      version: config.appVersion,
      uptimeSeconds: Math.floor(process.uptime()),
      db: dbOk ? 'connected' : 'disconnected',
    });
  });

  app.get('/metrics', async (_req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });

  app.use('/api/users', userRoutes);

  app.use((err: Error, req: AuthenticatedRequest, res: express.Response, _next: express.NextFunction) => {
    logger.error('Unhandled error', { err: err.message, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
