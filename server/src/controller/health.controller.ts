import { Controller, Get, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { ok } from '../common/api-response';
import { HealthService } from '../service/health.service';

@Controller('/v1/common')
export class HealthController {
  @Inject()
  ctx: Context;

  @Inject()
  healthService: HealthService;

  @Get('/health')
  async health() {
    const [mysql, redis] = await Promise.all([
      this.healthService.checkMysql(),
      this.healthService.checkRedis(),
    ]);

    const healthy = mysql.status === 'ok' && redis.status === 'ok';
    const data = {
      status: healthy ? ('ok' as const) : ('degraded' as const),
      uptime: Math.floor(process.uptime()),
      version: '0.1.0-foundation',
      checks: { mysql, redis },
    };

    if (!healthy) {
      // 见 05-ops-observability：依赖失败 HTTP 503，data 仍返回 checks
      this.ctx.status = 503;
      return {
        code: 50300,
        msg: 'service unavailable',
        data,
        requestId: this.ctx.requestId,
      };
    }

    return ok(data, this.ctx.requestId);
  }
}
