import { createHmac, randomUUID } from 'crypto';
import { mkdir, writeFile, readFile, access, stat, copyFile } from 'fs/promises';
import { createReadStream, constants as fsConstants } from 'fs';
import { dirname, join, resolve } from 'path';
import { Provide, Scope, ScopeEnum, Config } from '@midwayjs/core';
import { OssPort, OssUploadOptions, OssUploadResult } from './oss.port';
import { BizError } from '../../common/biz-error';
import { ErrorCode } from '../../common/error-codes';

function signSecret(): string {
  return process.env.JWT_SECRET || process.env.APP_KEYS || 'aibo-local-oss';
}

function publicBase(): string {
  const port = process.env.MIDWAY_SERVER_PORT || '7001';
  return process.env.PUBLIC_API_BASE || `http://127.0.0.1:${port}`;
}

@Provide()
@Scope(ScopeEnum.Singleton)
export class OssLocalAdapter implements OssPort {
  @Config('oss')
  ossConfig: {
    localRoot: string;
    envPrefix: string;
  };

  private rootDir(): string {
    return resolve(process.cwd(), this.ossConfig?.localRoot || '.data/oss');
  }

  private buildKey(category: string, ext: string): string {
    const now = new Date();
    const yyyy = String(now.getFullYear());
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const env = this.ossConfig?.envPrefix || process.env.NODE_ENV || 'local';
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
    const key = this.buildKey(options.category, options.ext);
    const full = join(this.rootDir(), key);
    await mkdir(dirname(full), { recursive: true });
    if (typeof data === 'string') {
      await copyFile(data, full);
    } else {
      await writeFile(full, data);
    }
    const url = await this.getSignedUrl(key, 7 * 24 * 3600);
    return { key, url };
  }

  async getSignedUrl(key: string, expiresSec = 900): Promise<string> {
    this.assertSafeKey(key);
    const exp = Math.floor(Date.now() / 1000) + expiresSec;
    const sign = createHmac('sha256', signSecret())
      .update(`${key}:${exp}`)
      .digest('hex');
    const q = new URLSearchParams({
      key,
      exp: String(exp),
      sign,
    });
    return `${publicBase()}/v1/common/files/download?${q.toString()}`;
  }

  async readObject(key: string): Promise<Buffer> {
    this.assertSafeKey(key);
    const full = join(this.rootDir(), key);
    try {
      await access(full, fsConstants.R_OK);
    } catch {
      throw new BizError(ErrorCode.NOT_FOUND, '文件不存在');
    }
    return readFile(full);
  }

  async openReadStream(key: string) {
    this.assertSafeKey(key);
    const full = join(this.rootDir(), key);
    try {
      await access(full, fsConstants.R_OK);
    } catch {
      throw new BizError(ErrorCode.NOT_FOUND, '文件不存在');
    }
    const info = await stat(full);
    return {
      stream: createReadStream(full),
      size: info.size,
    };
  }

  verifySign(key: string, exp: string, sign: string): void {
    this.assertSafeKey(key);
    const expNum = Number(exp);
    if (!expNum || expNum * 1000 < Date.now()) {
      throw new BizError(ErrorCode.UNAUTHORIZED, '签名已过期');
    }
    const expect = createHmac('sha256', signSecret())
      .update(`${key}:${expNum}`)
      .digest('hex');
    if (expect !== sign) {
      throw new BizError(ErrorCode.FORBIDDEN, '签名无效');
    }
  }
}
