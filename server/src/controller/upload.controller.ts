import { Controller, Post, Get, Inject, Files, Fields, Query, Body } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { UploadFileInfo } from '@midwayjs/upload';
import { ok } from '../common/api-response';
import { UploadService } from '../service/upload.service';
import { LoginRequiredMiddleware } from '../middleware/login-required.middleware';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';

class SignDTO {
  key: string;
}

@Controller('/v1/common')
export class UploadController {
  @Inject()
  ctx: Context;

  @Inject()
  uploadService: UploadService;

  /** UploadMiddleware 由 @midwayjs/upload 全局注册，勿再挂路由以免重复读流 */
  @Post('/upload', {
    middleware: [LoginRequiredMiddleware],
  })
  async upload(
    @Files() files: Array<UploadFileInfo<string>>,
    @Fields() fields: { category?: string }
  ) {
    const file = files?.[0];
    if (!file) {
      throw new BizError(ErrorCode.VALIDATION, '未选择文件');
    }
    // mode=file 时 file.data 为临时路径，直接落盘/上传，避免 85MB+ 视频再读进内存
    const result = await this.uploadService.uploadFile({
      filePath: typeof file.data === 'string' ? file.data : undefined,
      buffer: Buffer.isBuffer(file.data) ? file.data : undefined,
      filename: file.filename,
      mime: file.mimeType,
      category: fields?.category,
    });
    return ok(result, this.ctx.requestId);
  }

  /** 本地签名下载（OSS_MODE=test）；prod 应走 OSS 直链，勿经此接口拉大视频 */
  @Get('/files/download')
  async download(
    @Query('key') key: string,
    @Query('exp') exp: string,
    @Query('sign') sign: string
  ) {
    if (!key || !exp || !sign) {
      throw new BizError(ErrorCode.VALIDATION, '缺少签名参数');
    }
    this.uploadService.verifyLocalSign(key, exp, sign);
    const { stream, size } = await this.uploadService.openLocalStream(key);
    const name = key.split('/').pop() || 'file';
    const ext = (name.split('.').pop() || '').toLowerCase();
    const mimeMap: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      gif: 'image/gif',
      pdf: 'application/pdf',
      mp4: 'video/mp4',
      webm: 'video/webm',
      ogg: 'video/ogg',
      ogv: 'video/ogg',
      mov: 'video/quicktime',
      m4v: 'video/x-m4v',
    };
    const mime = mimeMap[ext] || 'application/octet-stream';
    const inline =
      mime.startsWith('image/') ||
      mime.startsWith('video/') ||
      mime === 'application/pdf';
    this.ctx.set('Content-Type', mime);
    this.ctx.set('Content-Length', String(size));
    this.ctx.set(
      'Content-Disposition',
      `${inline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(name)}"`
    );
    this.ctx.set('Cache-Control', 'private, max-age=3600');
    this.ctx.body = stream;
  }

  @Post('/files/sign', { middleware: [LoginRequiredMiddleware] })
  async resign(@Body() body: SignDTO) {
    if (!body?.key) {
      throw new BizError(ErrorCode.VALIDATION, '缺少 key');
    }
    const url = await this.uploadService.signUrl(body.key, 15 * 60);
    return ok({ key: body.key, url }, this.ctx.requestId);
  }
}
