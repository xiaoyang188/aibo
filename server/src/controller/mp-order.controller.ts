import { Controller, Get, Inject, Param, Query } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { ok } from '../common/api-response';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { MpAuthService } from '../service/mp-auth.service';
import { OrderService } from '../service/order.service';

/** 小程序只读订单：按绑定手机号经 customer 关联，永不创建订单 */
@Controller('/v1/mp')
export class MpOrderController {
  @Inject()
  ctx: Context;

  @Inject()
  orderService: OrderService;

  @Inject()
  mpAuthService: MpAuthService;

  @Get('/orders', { middleware: [AuthMiddleware] })
  async list(
    @Query('tab') tab?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    const phone = await this.mpAuthService.getBoundPhone(this.ctx.user.userId);
    const data = await this.orderService.listByCustomerPhone({
      phone,
      tab: tab || 'all',
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
    });
    return ok(data, this.ctx.requestId);
  }

  @Get('/orders/:id', { middleware: [AuthMiddleware] })
  async detail(@Param('id') id: string) {
    const phone = await this.mpAuthService.getBoundPhone(this.ctx.user.userId);
    const item = await this.orderService.getByIdForPhone(id, phone);
    return ok(item, this.ctx.requestId);
  }
}
