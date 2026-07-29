import { config as loadEnv } from 'dotenv';
import { join } from 'path';
import { MidwayConfig } from '@midwayjs/core';

// local / production 均从 server/.env 读取（勿提交 Git）
loadEnv({ path: join(__dirname, '../../.env') });

const port = Number(process.env.MIDWAY_SERVER_PORT || 7001);

export default {
  keys: process.env.APP_KEYS || 'aibo-local-change-me',
  koa: {
    port,
  },
  mysql: {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'aibo',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'aibo',
  },
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: Number(process.env.REDIS_PORT || 6379),
    password: process.env.REDIS_PASSWORD?.trim()
      ? process.env.REDIS_PASSWORD.trim()
      : undefined,
    db: Number(process.env.REDIS_DB || 0),
  },
} as MidwayConfig;
