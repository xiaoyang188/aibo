import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
} from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { MpMessageService } from '../service/mp-message.service';

class ReadAllDTO {
  @Rule(
    RuleType.string()
      .valid('platform', 'system', 'order', 'all')
      .optional()
      .allow('', null)
  )
  category?: string;
}

/** 方法级 Auth，避免与同前缀其它 Controller 的 options 冲突 */
@Controller('/v1/mp')
export class MpMessageController {
  @Inject()
  ctx: Context;

  @Inject()
  mpMessageService: MpMessageService;

  @Get('/messages', { middleware: [AuthMiddleware] })
  async list(
    @Query('category') category?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    const data = await this.mpMessageService.list({
      userId: this.ctx.user.userId,
      category,
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
    });
    return ok(data, this.ctx.requestId);
  }

  @Get('/messages/unread-count', { middleware: [AuthMiddleware] })
  async unreadCount() {
    const count = await this.mpMessageService.countUnread(
      this.ctx.user.userId
    );
    return ok({ count }, this.ctx.requestId);
  }

  @Get('/messages/:id', { middleware: [AuthMiddleware] })
  async detail(@Param('id') id: string) {
    const item = await this.mpMessageService.getDetail(
      this.ctx.user.userId,
      id
    );
    return ok(item, this.ctx.requestId);
  }

  @Post('/messages/read-all', { middleware: [AuthMiddleware] })
  async readAll(@Body() body: ReadAllDTO) {
    const category =
      body?.category && body.category !== 'all' ? body.category : undefined;
    const data = await this.mpMessageService.markAllRead(
      this.ctx.user.userId,
      category
    );
    return ok(data, this.ctx.requestId);
  }

  @Post('/messages/:id/delete', { middleware: [AuthMiddleware] })
  async remove(@Param('id') id: string) {
    const data = await this.mpMessageService.softDelete(
      this.ctx.user.userId,
      id
    );
    return ok(data, this.ctx.requestId);
  }
}
