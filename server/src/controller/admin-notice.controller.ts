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
import { ok } from '../common/api-response';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { AdminNoticeService } from '../service/admin-notice.service';

@Controller('/v1/admin/notices', { middleware: [AuthMiddleware] })
export class AdminNoticeController {
  @Inject()
  ctx: Context;

  @Inject()
  adminNoticeService: AdminNoticeService;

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
