import {
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Put,
  Query,
} from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { PassThrough } from 'stream';
import { ok } from '../common/api-response';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { AdminNoticeService } from '../service/admin-notice.service';
import { AdminNoticeStreamService } from '../service/admin-notice-stream.service';

@Controller('/v1/admin/notices', { middleware: [AuthMiddleware] })
export class AdminNoticeController {
  @Inject()
  ctx: Context;

  @Inject()
  adminNoticeService: AdminNoticeService;

  @Inject()
  adminNoticeStreamService: AdminNoticeStreamService;

  @Get('/stream')
  async stream() {
    const stream = new PassThrough();
    this.ctx.status = 200;
    this.ctx.set('Content-Type', 'text/event-stream; charset=utf-8');
    this.ctx.set('Cache-Control', 'no-cache, no-transform');
    this.ctx.set('Connection', 'keep-alive');
    this.ctx.set('X-Accel-Buffering', 'no');
    this.ctx.body = stream;

    const clientId = this.adminNoticeStreamService.register(stream);
    this.ctx.req.on('close', () => {
      this.adminNoticeStreamService.unregister(clientId);
    });
  }

  @Get('/')
  async list(@Query('limit') limit?: string) {
    return ok(
      await this.adminNoticeService.list(limit ? Number(limit) : 20),
      this.ctx.requestId
    );
  }

  @Put('/read-all')
  async markAllRead() {
    return ok(
      await this.adminNoticeService.markAllRead(),
      this.ctx.requestId
    );
  }

  @Put('/:id/read')
  async markRead(@Param('id') id: string) {
    return ok(await this.adminNoticeService.markRead(id), this.ctx.requestId);
  }

  @Post('/clear')
  async clear() {
    return ok(await this.adminNoticeService.clearAll(), this.ctx.requestId);
  }
}
