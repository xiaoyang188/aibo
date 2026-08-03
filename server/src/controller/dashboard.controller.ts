import { Controller, Get, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { ok } from '../common/api-response';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { DashboardService } from '../service/dashboard.service';

@Controller('/v1/admin/dashboard', { middleware: [AuthMiddleware] })
export class DashboardController {
  @Inject()
  ctx: Context;

  @Inject()
  dashboardService: DashboardService;

  @Get('/')
  async summary() {
    return ok(await this.dashboardService.getSummary(), this.ctx.requestId);
  }
}
