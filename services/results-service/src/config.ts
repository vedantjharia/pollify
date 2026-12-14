import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4004),
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://pollify:pollify_dev_password_change_me@localhost:5432/pollify_results',
  userServiceUrl: process.env.USER_SERVICE_URL || 'http://localhost:4001',
  pollServiceUrl: process.env.POLL_SERVICE_URL || 'http://localhost:4002',
  votingServiceUrl: process.env.VOTING_SERVICE_URL || 'http://localhost:4003',
  prometheusUrl: process.env.PROMETHEUS_URL || 'http://prometheus:9090',
  githubRepo: process.env.GITHUB_REPO || '',
  githubToken: process.env.GITHUB_TOKEN || '',
  appVersion: process.env.APP_VERSION || '1.0.0',
  gitSha: process.env.GIT_SHA || 'local-dev',
  nodeEnv: process.env.NODE_ENV || 'development',
};
