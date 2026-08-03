import { Body, Controller, Inject, Post } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { ok } from '../common/api-response';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId } from '../common/crypto';
import { RedisKey } from '../common/redis-keys';
import { MysqlService } from '../service/mysql.service';
import { RedisService } from '../service/redis.service';

class MpFeedbackDTO {
  @Rule(RuleType.string().required().min(5).max(2000))
  content: string;

  @Rule(RuleType.string().optional().allow('', null).max(64))
  contact?: string;

  /** 原型类型：不入库，拼进 content 前缀 */
  @Rule(
    RuleType.string()
      .valid('feature', 'experience', 'other')
      .optional()
      .allow('', null)
  )
  type?: string;
}

const TYPE_LABEL: Record<string, string> = {
  feature: '功能建议',
  experience: '体验问题',
  other: '其他',
};

/** 小程序公开意见反馈 */
@Controller('/v1/mp')
export class MpFeedbackController {
  @Inject()
  ctx: Context;

  @Inject()
  mysqlService: MysqlService;

  @Inject()
  redisService: RedisService;

  @Post('/feedback')
  async create(@Body() body: MpFeedbackDTO) {
    let content = String(body.content || '').trim();
    if (content.length < 5) {
      throw new BizError(ErrorCode.VALIDATION, '请填写至少 5 个字的反馈内容');
    }
    const type = String(body.type || '').trim();
    if (type && TYPE_LABEL[type]) {
      content = `[${TYPE_LABEL[type]}] ${content}`;
    }
    const contact = String(body.contact || '').trim() || null;

    const ip =
      this.ctx.ip ||
      String(this.ctx.get('x-forwarded-for') || '')
        .split(',')[0]
        .trim() ||
      'unknown';
    await this.assertIpRateLimit(ip);

    const id = newId('fb');
    await this.mysqlService.execute(
      `INSERT INTO user_feedback (id, source, content, contact, status)
       VALUES (?, 'mp', ?, ?, 'pending')`,
      [id, content, contact]
    );

    return ok({ id }, this.ctx.requestId);
  }

  private async assertIpRateLimit(ip: string) {
    const limitKey = RedisKey.mpFeedbackIp(ip);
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
