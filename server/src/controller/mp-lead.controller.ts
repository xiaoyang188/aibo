import { Body, Controller, Get, Inject, Post, Query } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { RedisKey } from '../common/redis-keys';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { LeadService } from '../service/lead.service';
import { JwtService } from '../service/jwt.service';
import { RedisService } from '../service/redis.service';

class MpLeadCreateDTO {
  @Rule(RuleType.string().valid('list', 'device').required())
  scene: 'list' | 'device';

  @Rule(RuleType.string().required().max(64))
  contactName: string;

  @Rule(RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/))
  phone: string;

  @Rule(RuleType.string().required().max(64))
  city: string;

  @Rule(RuleType.string().required().max(64))
  monthlyVolume: string;

  @Rule(RuleType.string().required().max(128))
  companyName: string;

  @Rule(RuleType.array().items(RuleType.object()).min(1).required())
  devices: Array<{
    id?: string;
    name: string;
    qty?: number;
    monthlyRent?: number;
  }>;
}

/** 小程序留资：公开创建 + 登录后按账号查看本人提交 */
@Controller('/v1/mp')
export class MpLeadController {
  @Inject()
  ctx: Context;

  @Inject()
  leadService: LeadService;

  @Inject()
  jwtService: JwtService;

  @Inject()
  redisService: RedisService;

  @Post('/leads')
  async create(@Body() body: MpLeadCreateDTO) {
    const companyName = String(body.companyName || '').trim();
    const monthlyVolume = String(body.monthlyVolume || '').trim();
    const city = String(body.city || '').trim();
    if (!companyName) {
      throw new BizError(ErrorCode.VALIDATION, '请填写公司名称');
    }
    if (!city) {
      throw new BizError(ErrorCode.VALIDATION, '请填写企业所在城市');
    }
    if (!monthlyVolume) {
      throw new BizError(ErrorCode.VALIDATION, '请选择月打印量');
    }

    const rawDevices = Array.isArray(body.devices) ? body.devices : [];
    const devices = rawDevices
      .map((d) => ({
        name: String(d?.name || '').trim(),
        qty: Math.max(1, Math.min(999, Number(d?.qty) || 1)),
        monthlyRent:
          d?.monthlyRent != null && !Number.isNaN(Number(d.monthlyRent))
            ? Number(d.monthlyRent)
            : undefined,
      }))
      .filter((d) => d.name);

    if (!devices.length) {
      throw new BizError(ErrorCode.VALIDATION, '请至少选择一台设备');
    }

    const ip =
      (this.ctx.ip ||
        String(this.ctx.get('x-forwarded-for') || '')
          .split(',')[0]
          .trim() ||
        'unknown') ||
      'unknown';
    await this.assertIpRateLimit(ip);

    const source = body.scene === 'device' ? 'mp_device' : 'mp_list';
    const mpUserId = this.tryMpUserId();
    const lead = await this.leadService.create({
      source,
      contactName: body.contactName,
      phone: body.phone,
      city,
      monthlyVolume,
      industryNeed: companyName,
      devices,
      mpUserId,
    });

    return ok({ id: lead.id, code: lead.code }, this.ctx.requestId);
  }

  @Get('/leads', { middleware: [AuthMiddleware] })
  async myLeads(
    @Query('tab') tab?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    const data = await this.leadService.listByMpUser({
      mpUserId: this.ctx.user.userId,
      tab: tab || 'all',
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
    });
    return ok(data, this.ctx.requestId);
  }

  /** 提交时若带登录 token，则绑定到当前账号；未登录则仅落库不留「我的提交」关联 */
  private tryMpUserId(): string | null {
    const header = this.ctx.get('authorization') || '';
    const m = header.match(/^Bearer\s+(.+)$/i);
    if (!m) return null;
    try {
      const payload = this.jwtService.verifyAccess(m[1].trim());
      if (payload.type !== 'mp') return null;
      return payload.sub;
    } catch {
      return null;
    }
  }

  private async assertIpRateLimit(ip: string) {
    const limitKey = RedisKey.mpLeadIp(ip);
    const count = Number((await this.redisService.get(limitKey)) || '0');
    if (count >= 10) {
      throw new BizError(ErrorCode.RATE_LIMIT, '提交过于频繁，请稍后再试');
    }
    if (count === 0) {
      await this.redisService.setex(limitKey, 3600, '1');
    } else {
      await this.redisService.incr(limitKey);
    }
  }
}
