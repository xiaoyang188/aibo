import { extname } from 'path';
import { stat } from 'fs/promises';
import { Provide, Inject, Init, Config } from '@midwayjs/core';
import { OssPort } from '../adapter/oss/oss.port';
import { OssLocalAdapter } from '../adapter/oss/oss.local.adapter';
import { OssAliyunAdapter } from '../adapter/oss/oss.aliyun.adapter';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';

const IMAGE_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const DOC_MIME = new Set(['application/pdf']);

const VIDEO_MIME = new Set([
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime',
  'video/x-m4v',
]);

const VIDEO_EXT = new Set(['mp4', 'webm', 'ogg', 'ogv', 'mov', 'm4v']);

const IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);

function isVideoFile(mime: string, ext: string) {
  return VIDEO_MIME.has(mime) || VIDEO_EXT.has(ext);
}

function isAllowedMime(mime: string, ext: string) {
  if (IMAGE_MIME.has(mime) || DOC_MIME.has(mime) || VIDEO_MIME.has(mime)) {
    return true;
  }
  // 部分浏览器上传视频时 mime 为空或 octet-stream
  if (
    (!mime || mime === 'application/octet-stream') &&
    (VIDEO_EXT.has(ext) || IMAGE_EXT.has(ext) || ext === 'pdf')
  ) {
    return true;
  }
  return false;
}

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
    /** 小文件可直接传 Buffer；大视频优先传临时路径，避免二次进内存 */
    buffer?: Buffer;
    filePath?: string;
    filename: string;
    mime: string;
    category?: string;
  }) {
    const mime = (input.mime || 'application/octet-stream').toLowerCase();
    const ext = (extname(input.filename || '').replace('.', '') || 'bin').toLowerCase();
    const video = isVideoFile(mime, ext);

    const maxMb = video
      ? Number(process.env.OSS_UPLOAD_VIDEO_MAX_MB || 100)
      : Number(this.ossConfig?.maxMb || process.env.OSS_UPLOAD_MAX_MB || 10);
    const maxBytes = maxMb * 1024 * 1024;

    let size = 0;
    let data: Buffer | string;
    if (input.filePath) {
      try {
        size = (await stat(input.filePath)).size;
      } catch {
        throw new BizError(ErrorCode.VALIDATION, '未选择文件');
      }
      data = input.filePath;
    } else if (input.buffer?.length) {
      size = input.buffer.length;
      data = input.buffer;
    } else {
      throw new BizError(ErrorCode.VALIDATION, '未选择文件');
    }

    if (size > maxBytes) {
      throw new BizError(ErrorCode.FILE_SIZE);
    }

    if (!isAllowedMime(mime, ext)) {
      throw new BizError(ErrorCode.FILE_TYPE);
    }

    const category = (input.category || 'upload').replace(/[^a-zA-Z0-9_-]/g, '');
    try {
      return await this.adapter.upload(data, {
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

  /** 从签名下载 URL 里提取 key（兼容只存了 url、未存 key 的旧数据） */
  extractKeyFromUrl(url?: string | null): string | null {
    if (!url) return null;
    try {
      const decoded = String(url).replace(/&amp;/g, '&').trim();
      const u = new URL(decoded, 'http://127.0.0.1');
      const keyParam = u.searchParams.get('key');
      if (keyParam && !keyParam.includes('..')) return keyParam;

      // 阿里云 OSS 签名 URL：对象 key 在 pathname
      const isOssSigned =
        u.searchParams.has('Signature') ||
        u.searchParams.has('x-oss-signature') ||
        (u.searchParams.has('Expires') && u.searchParams.has('OSSAccessKeyId'));
      if (isOssSigned) {
        const pathKey = decodeURIComponent(u.pathname.replace(/^\//, ''));
        if (pathKey && !pathKey.includes('..')) return pathKey;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * 读取展示用 URL：优先用 key 重新签名（避免入库的 15 分钟签名过期）。
   * 默认有效期 7 天。
   */
  async resolveUrl(
    key?: string | null,
    fallbackUrl?: string | null,
    expiresSec = 7 * 24 * 3600
  ): Promise<string | null> {
    const resolvedKey = (key && String(key).trim()) || this.extractKeyFromUrl(fallbackUrl);
    if (resolvedKey) {
      try {
        return await this.signUrl(resolvedKey, expiresSec);
      } catch {
        /* keep fallback */
      }
    }
    return fallbackUrl || null;
  }

  /**
   * 富文本正文里的 img/video/a 资源地址重新签名。
   * 封面等字段有 cover_key 可单独 resolve；正文只存了 HTML，签名过期后会裂图。
   */
  async resolveHtmlMediaUrls(
    html?: string | null,
    expiresSec = 7 * 24 * 3600
  ): Promise<string> {
    const raw = String(html || '');
    if (!raw.trim()) return raw;

    const attrRe = /\s(src|href|poster)=("|')(.*?)\2/gi;
    const found: string[] = [];
    let match: RegExpExecArray | null;
    attrRe.lastIndex = 0;
    while ((match = attrRe.exec(raw)) !== null) {
      found.push(String(match[3] || ''));
    }
    if (!found.length) return raw;

    const freshByRaw = new Map<string, string>();
    for (const original of found) {
      if (freshByRaw.has(original)) continue;
      const decoded = original.replace(/&amp;/g, '&');
      const key = this.extractKeyFromUrl(decoded);
      if (!key) {
        freshByRaw.set(original, original);
        continue;
      }
      try {
        const signed = await this.signUrl(key, expiresSec);
        // HTML 属性内 & 需写成 &amp;，与编辑器 encodeMediaUrlAmp 一致
        freshByRaw.set(original, signed.replace(/&/g, '&amp;'));
      } catch {
        freshByRaw.set(original, original);
      }
    }

    return raw.replace(attrRe, (full, attr: string, q: string, url: string) => {
      const next = freshByRaw.get(url);
      if (!next || next === url) return full;
      return ` ${attr}=${q}${next}${q}`;
    });
  }

  async readLocal(key: string) {
    return this.ossLocalAdapter.readObject(key);
  }

  /** 流式读取本地文件，避免大视频整文件进内存 */
  openLocalStream(key: string) {
    return this.ossLocalAdapter.openReadStream(key);
  }

  verifyLocalSign(key: string, exp: string, sign: string) {
    this.ossLocalAdapter.verifySign(key, exp, sign);
  }
}
