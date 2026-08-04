import { Configuration, App, Config } from '@midwayjs/core';
import * as koa from '@midwayjs/koa';
import * as validate from '@midwayjs/validate';
import * as info from '@midwayjs/info';
import * as upload from '@midwayjs/upload';
import { mkdirSync } from 'fs';
import { join } from 'path';
import './interface';
import { DefaultErrorFilter } from './filter/default.filter';
import { NotFoundFilter } from './filter/notfound.filter';
import { RequestIdMiddleware } from './middleware/request-id.middleware';
import { ReportMiddleware } from './middleware/report.middleware';

@Configuration({
  imports: [
    koa,
    validate,
    upload,
    {
      component: info,
      enabledEnvironment: ['local'],
    },
  ],
  importConfigs: [join(__dirname, './config')],
})
export class MainConfiguration {
  @App('koa')
  app: koa.Application;

  @Config('upload')
  uploadConfig: { tmpdir?: string };

  async onReady() {
    // 兜底：系统 TEMP 被清理后，仍保证上传临时目录存在
    const tmpdir =
      this.uploadConfig?.tmpdir || join(__dirname, '../.data/upload-tmp');
    mkdirSync(tmpdir, { recursive: true });

    this.app.useMiddleware([RequestIdMiddleware, ReportMiddleware]);
    this.app.useFilter([NotFoundFilter, DefaultErrorFilter]);
  }
}
