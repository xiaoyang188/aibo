import { config as loadEnv } from 'dotenv';
import { join } from 'path';
import { MidwayConfig } from '@midwayjs/core';

// local / production 均从 server/.env 读取（勿提交 Git）
loadEnv({ path: join(__dirname, '../../.env') });

const port = Number(process.env.MIDWAY_SERVER_PORT || 7001);

/** 与 UploadService 允许类型对齐；勿用系统 TEMP（易被清理导致 ENOENT） */
const uploadTmpDir = join(__dirname, '../../.data/upload-tmp');
const uploadImageMaxMb = Number(process.env.OSS_UPLOAD_MAX_MB || 10);
const uploadVideoMaxMb = Number(process.env.OSS_UPLOAD_VIDEO_MAX_MB || 100);
const uploadMaxMb = Math.max(uploadImageMaxMb, uploadVideoMaxMb);
/** 大写 MB=1024 进制；再 +2MiB 给 multipart，避免接近上限的视频被中间件误杀 */
const uploadFileSizeLimit = `${uploadMaxMb + 2}MB`;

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
    maxMb: uploadImageMaxMb,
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
    // 勿用小写 mb（1000 进制≈95MiB），接近 100MB 的视频会被误拒
    fileSize: uploadFileSizeLimit,
    // null=不在中间件拦扩展名（大小写/无后缀由 UploadService 校验），避免被掐断成 Network Error
    whitelist: null,
    tmpdir: uploadTmpDir,
    // 仅解析上传接口，避免任意 POST 被当成 multipart 写临时盘
    match: /\/v1\/common\/upload/,
  },
} as MidwayConfig;
