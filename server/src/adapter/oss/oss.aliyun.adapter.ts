import { randomUUID } from 'crypto';
import { Provide, Scope, ScopeEnum, Init, Config } from '@midwayjs/core';
import OSS from 'ali-oss';
import { OssPort, OssUploadOptions, OssUploadResult } from './oss.port';
import { BizError } from '../../common/biz-error';
import { ErrorCode } from '../../common/error-codes';

function requireEnv(keys: string[]) {
  const missing = keys.filter((k) => !String(process.env[k] || '').trim());
  if (missing.length) {
    throw new Error(
      `OSS_MODE=prod 缺少环境变量: ${missing.join(', ')}（见 server/.env.example）`
    );
  }
}

/** OSS_MODE=prod：阿里云 OSS 私有桶 + 签名 URL */
@Provide()
@Scope(ScopeEnum.Singleton)
export class OssAliyunAdapter implements OssPort {
  @Config('oss')
  ossConfig: {
    envPrefix: string;
  };

  private client: OSS | null = null;

  @Init()
  async init() {
    if ((process.env.OSS_MODE || 'test') !== 'prod') return;
    requireEnv([
      'OSS_REGION',
      'OSS_BUCKET',
      'OSS_ACCESS_KEY_ID',
      'OSS_ACCESS_KEY_SECRET',
    ]);
    const region = process.env.OSS_REGION!.trim();
    this.client = new OSS({
      region: region.startsWith('oss-') ? region : `oss-${region}`,
      accessKeyId: process.env.OSS_ACCESS_KEY_ID!.trim(),
      accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET!.trim(),
      bucket: process.env.OSS_BUCKET!.trim(),
      secure: true,
      // 大视频（约 100MB）上传需更长超时
      timeout: 600000,
    });
  }

  private buildKey(category: string, ext: string): string {
    const now = new Date();
    const yyyy = String(now.getFullYear());
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const env = this.ossConfig?.envPrefix || process.env.NODE_ENV || 'prod';
    const safeCat = category.replace(/[^a-zA-Z0-9_-]/g, '') || 'upload';
    const safeExt = ext.replace(/[^a-zA-Z0-9]/g, '') || 'bin';
    return `${env}/${safeCat}/${yyyy}/${mm}/${randomUUID()}.${safeExt}`;
  }

  private assertSafeKey(key: string): void {
    if (!key || key.includes('..') || key.startsWith('/') || key.includes('\\')) {
      throw new BizError(ErrorCode.VALIDATION, '非法文件路径');
    }
  }

  async upload(
    data: Buffer | string,
    options: OssUploadOptions
  ): Promise<OssUploadResult> {
    if (!this.client) {
      throw new BizError(
        ErrorCode.OSS_UNAVAILABLE,
        '阿里云 OSS 未初始化，请检查 OSS_MODE=prod 与密钥配置'
      );
    }
    const key = this.buildKey(options.category, options.ext);
    try {
      await this.client.put(key, data, {
        headers: options.mime
          ? { 'Content-Type': options.mime }
          : undefined,
      });
      const url = await this.getSignedUrl(key, 7 * 24 * 3600);
      return { key, url };
    } catch (e) {
      if (e instanceof BizError) throw e;
      console.error(
        JSON.stringify({
          level: 'error',
          msg: 'aliyun oss upload failed',
          error: e instanceof Error ? e.message : String(e),
        })
      );
      throw new BizError(ErrorCode.OSS_UNAVAILABLE);
    }
  }

  async getSignedUrl(key: string, expiresSec = 900): Promise<string> {
    this.assertSafeKey(key);
    if (!this.client) {
      throw new BizError(ErrorCode.OSS_UNAVAILABLE, '阿里云 OSS 未初始化');
    }
    try {
      const url = this.client.signatureUrl(key, {
        expires: Math.max(60, Number(expiresSec) || 900),
        method: 'GET',
      });
      return url;
    } catch (e) {
      console.error(
        JSON.stringify({
          level: 'error',
          msg: 'aliyun oss sign failed',
          error: e instanceof Error ? e.message : String(e),
        })
      );
      throw new BizError(ErrorCode.OSS_UNAVAILABLE);
    }
  }
}
