import { Body, Controller, Get, Inject, Post, Query } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { Rule, RuleType } from '@midwayjs/validate';
import { RowDataPacket } from 'mysql2';
import { ok } from '../common/api-response';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId, isMobilePhone } from '../common/crypto';
import { RedisKey } from '../common/redis-keys';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { JwtService } from '../service/jwt.service';
import { MysqlService } from '../service/mysql.service';
import { RedisService } from '../service/redis.service';

class MpFeedbackDTO {
  @Rule(RuleType.string().required().min(5).max(500))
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

  @Inject()
  jwtService: JwtService;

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
    if (contact && /^\d{11}$/.test(contact) && !isMobilePhone(contact)) {
      throw new BizError(ErrorCode.VALIDATION, '请填写正确手机号');
    }

    const ip =
      this.ctx.ip ||
      String(this.ctx.get('x-forwarded-for') || '')
        .split(',')[0]
        .trim() ||
      'unknown';
    await this.assertIpRateLimit(ip);

    const id = newId('fb');
    const userId = this.tryMpUserId();
    await this.mysqlService.execute(
      `INSERT INTO user_feedback (id, source, user_id, content, contact, status)
       VALUES (?, 'mp', ?, ?, ?, 'pending')`,
      [id, userId, content, contact]
    );

    return ok({ id }, this.ctx.requestId);
  }

  @Get('/feedback', { middleware: [AuthMiddleware] })
  async myList(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    const userId = this.ctx.user?.userId;
    if (!userId) {
      throw new BizError(ErrorCode.UNAUTHORIZED);
    }
    const current = Math.max(1, Number(page || 1));
    const size = Math.min(50, Math.max(1, Number(pageSize || 20)));
    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total FROM user_feedback WHERE source = 'mp' AND user_id = ?`,
      [userId]
    );
    const total = Number(countRows[0]?.total || 0);
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id, content, contact, status, reply_note, created_at, updated_at
       FROM user_feedback
       WHERE source = 'mp' AND user_id = ?
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, size, (current - 1) * size]
    );
    return ok(
      {
        list: rows.map((r) => this.toPublic(r)),
        total,
        page: current,
        pageSize: size,
      },
      this.ctx.requestId
    );
  }

  private toPublic(r: RowDataPacket) {
    const raw = String(r.content || '');
    const m = raw.match(/^\[(功能建议|体验问题|其他)\]\s*/);
    const status = r.status === 'done' ? 'done' : 'pending';
    return {
      id: r.id,
      typeLabel: m ? m[1] : '意见反馈',
      content: m ? raw.slice(m[0].length) : raw,
      status,
      statusLabel: status === 'done' ? '已处理' : '处理中',
      replyNote: r.reply_note || '',
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private tryMpUserId(): string | null {
    try {
      const header = this.ctx.get('authorization') || '';
      const m = header.match(/^Bearer\s+(.+)$/i);
      if (!m) return null;
      const payload = this.jwtService.verifyAccess(m[1].trim());
      if (payload.type === 'mp' && payload.sub) return payload.sub;
    } catch {
      /* 未登录或 token 无效时仍允许匿名提交 */
    }
    return null;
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
