import { Controller, Get, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { createReadStream, existsSync, statSync } from 'fs';
import { join, normalize, extname } from 'path';

const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
};

/**
 * 把官网 public/assets 挂到 API，供小程序本地联调加载 Banner/封面图
 * 访问：GET /assets/mock/xxx.jpg
 */
@Controller('/')
export class PublicAssetsController {
  @Inject()
  ctx: Context;

  @Get('/assets/*')
  async assets() {
    const raw = String(this.ctx.path || '').replace(/^\/assets\/?/, '');
    const safe = normalize(raw).replace(/^(\.\.(\/|\\|$))+/, '');
    if (!safe || safe.includes('..')) {
      this.ctx.status = 400;
      return;
    }

    const root = join(__dirname, '../../../apps/web/public/assets');
    const file = join(root, safe);
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
      this.ctx.status = 404;
      return;
    }

    const ext = extname(file).toLowerCase();
    this.ctx.type = MIME[ext] || 'application/octet-stream';
    this.ctx.set('Cache-Control', 'public, max-age=3600');
    this.ctx.body = createReadStream(file);
  }
}
