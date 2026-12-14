import { createApp } from './app';
import { config } from './config';
import { initDb, pool } from './db';
import { logger } from './logger';

async function start() {
  await initDb();
  const app = createApp();
  const server = app.listen(config.port, () => {
    logger.info(`poll-service listening on port ${config.port}`);
  });

  const shutdown = async () => {
    logger.info('Shutting down poll-service');
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  logger.error('Failed to start poll-service', { err });
  process.exit(1);
});
