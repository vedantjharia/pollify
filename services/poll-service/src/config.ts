import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4002),
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://pollify:pollify_dev_password_change_me@localhost:5432/pollify_polls',
  jwtSecret: process.env.JWT_SECRET || 'dev_jwt_secret_change_in_production_minimum_32_chars',
  appVersion: process.env.APP_VERSION || '1.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
};
