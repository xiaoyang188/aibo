import { Controller, Get, Inject, Param, Query } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { ok } from '../common/api-response';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { OrderService } from '../service/order.service';

/** 小程序只读订单：按登录账号经线索关联，与留资手机号无关 */
@Controller('/v1/mp')
export class MpOrderController {
  @Inject()
  ctx: Context;

  @Inject()
  orderService: OrderService;

  @Get('/orders', { middleware: [AuthMiddleware] })
  async list(
    @Query('tab') tab?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    const data = await this.orderService.listByMpUser({
      mpUserId: this.ctx.user.userId,
      tab: tab || 'all',
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
    });
    return ok(data, this.ctx.requestId);
  }

  @Get('/orders/:id', { middleware: [AuthMiddleware] })
  async detail(@Param('id') id: string) {
    const item = await this.orderService.getByIdForMpUser(
      id,
      this.ctx.user.userId
    );
    return ok(item, this.ctx.requestId);
  }
}
