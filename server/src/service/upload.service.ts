import { extname } from 'path';
import { Provide, Inject, Init, Config } from '@midwayjs/core';
import { OssPort } from '../adapter/oss/oss.port';
import { OssLocalAdapter } from '../adapter/oss/oss.local.adapter';
import { OssAliyunAdapter } from '../adapter/oss/oss.aliyun.adapter';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

@Provide()
export class UploadService {
  @Inject()
  ossLocalAdapter: OssLocalAdapter;

  @Inject()
  ossAliyunAdapter: OssAliyunAdapter;

  @Config('oss')
  ossConfig: {
    mode: string;
    maxMb: number;
  };

  private adapter: OssPort;

  @Init()
  async init() {
    const mode = this.ossConfig?.mode || process.env.OSS_MODE || 'test';
    this.adapter = mode === 'prod' ? this.ossAliyunAdapter : this.ossLocalAdapter;
  }

  async uploadFile(input: {
    buffer: Buffer;
    filename: string;
    mime: string;
    category?: string;
  }) {
    const maxMb = Number(this.ossConfig?.maxMb || process.env.OSS_UPLOAD_MAX_MB || 10);
    const maxBytes = maxMb * 1024 * 1024;
    if (!input.buffer?.length) {
      throw new BizError(ErrorCode.VALIDATION, '未选择文件');
    }
    if (input.buffer.length > maxBytes) {
      throw new BizError(ErrorCode.FILE_SIZE);
    }

    const mime = (input.mime || 'application/octet-stream').toLowerCase();
    const ext = (extname(input.filename || '').replace('.', '') || 'bin').toLowerCase();

    // 奠基期：白名单优先；其它类型放行但打日志（业务期再收紧）
    if (!ALLOWED_MIME.has(mime)) {
      console.info(
        JSON.stringify({
          level: 'info',
          msg: 'upload loose mime allowed (foundation)',
          mime,
          ext,
        })
      );
    }

    const category = (input.category || 'upload').replace(/[^a-zA-Z0-9_-]/g, '');
    try {
      return await this.adapter.upload(input.buffer, {
        category: category || 'upload',
        mime,
        ext,
      });
    } catch (err) {
      if (err instanceof BizError) throw err;
      throw new BizError(ErrorCode.OSS_UNAVAILABLE);
    }
  }

  async signUrl(key: string, expiresSec?: number) {
    return this.adapter.getSignedUrl(key, expiresSec);
  }

  async readLocal(key: string) {
    return this.ossLocalAdapter.readObject(key);
  }

  verifyLocalSign(key: string, exp: string, sign: string) {
    this.ossLocalAdapter.verifySign(key, exp, sign);
  }
}
