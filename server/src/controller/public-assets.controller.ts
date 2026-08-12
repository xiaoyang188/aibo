import { Controller, Get, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { createReadStream, existsSync, statSync } from 'fs';
import { join, normalize, extname, resolve, relative, isAbsolute } from 'path';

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

function candidateRoots(): string[] {
  const cwd = process.cwd();
  const fromEnv = (process.env.WEB_ASSETS_ROOT || '').trim();
  const list = [
    fromEnv,
    'D:/aibo/web/assets',
    join(cwd, '../web/assets'),
    join(cwd, 'web/assets'),
    join(__dirname, '../../../apps/web/public/assets'),
    join(__dirname, '../../../../apps/web/public/assets'),
    join(cwd, '../apps/web/public/assets'),
  ];
  return [...new Set(list.filter(Boolean).map((p) => resolve(p)))];
}

function isInsideRoot(root: string, file: string): boolean {
  const rel = relative(root, file);
  return !!rel && !rel.startsWith('..') && !isAbsolute(rel);
}

/**
 * 把官网 assets 挂到 API，供小程序加载 Banner/封面
 * 访问：GET /assets/mock/xxx.jpg
 * 生产请设 WEB_ASSETS_ROOT=D:/aibo/web/assets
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

    let file: string | null = null;
    for (const root of candidateRoots()) {
      if (!existsSync(root)) continue;
      const candidate = resolve(root, safe);
      if (!isInsideRoot(root, candidate)) continue;
      if (existsSync(candidate) && statSync(candidate).isFile()) {
        file = candidate;
        break;
      }
    }

    if (!file) {
      this.ctx.status = 404;
      return;
    }

    const ext = extname(file).toLowerCase();
    this.ctx.type = MIME[ext] || 'application/octet-stream';
    this.ctx.set('Cache-Control', 'public, max-age=3600');
    this.ctx.body = createReadStream(file);
  }
}
