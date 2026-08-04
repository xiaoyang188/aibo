import { config as loadEnv } from 'dotenv';
import { join } from 'path';
import { MidwayConfig } from '@midwayjs/core';

// local / production 均从 server/.env 读取（勿提交 Git）
loadEnv({ path: join(__dirname, '../../.env') });

const port = Number(process.env.MIDWAY_SERVER_PORT || 7001);

/** 与 UploadService.ALLOWED_MIME 对齐；勿用系统 TEMP（易被清理导致 ENOENT） */
const uploadTmpDir = join(__dirname, '../../.data/upload-tmp');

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
  oss: {
    mode: process.env.OSS_MODE || 'test',
    maxMb: Number(process.env.OSS_UPLOAD_MAX_MB || 10),
    localRoot: process.env.OSS_LOCAL_ROOT || '.data/oss',
    envPrefix: process.env.NODE_ENV || 'local',
    region: process.env.OSS_REGION || '',
    bucket: process.env.OSS_BUCKET || '',
  },
  sms: {
    mode: process.env.SMS_MODE || 'test',
    signName: process.env.SMS_SIGN_NAME || '',
    templateCode: process.env.SMS_TEMPLATE_CODE || '',
  },
  upload: {
    mode: 'file',
    fileSize: `${Number(process.env.OSS_UPLOAD_MAX_MB || 10)}mb`,
    whitelist: ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.pdf'],
    tmpdir: uploadTmpDir,
    // 仅解析上传接口，避免任意 POST 被当成 multipart 写临时盘
    match: /\/v1\/common\/upload/,
  },
} as MidwayConfig;
