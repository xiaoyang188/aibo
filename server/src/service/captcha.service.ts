import { Provide, Inject } from '@midwayjs/core';
import { randomBytes } from 'crypto';
import { RedisService } from './redis.service';
import { RedisKey } from '../common/redis-keys';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';

@Provide()
export class CaptchaService {
  @Inject()
  redisService: RedisService;

  async assertValid(captchaToken: string): Promise<void> {
    if (!captchaToken) {
      throw new BizError(ErrorCode.CAPTCHA_INVALID);
    }
    const mode = process.env.CAPTCHA_MODE || 'test';
    if (mode === 'test') {
      const allow = process.env.CAPTCHA_TEST_TOKEN || 'test-captcha-ok';
      if (captchaToken !== allow) {
        throw new BizError(ErrorCode.CAPTCHA_INVALID);
      }
      return;
    }
    // prod：校验 Redis 中一次性 token
    const key = RedisKey.captcha(captchaToken);
    const ok = await this.redisService.exists(key);
    if (!ok) throw new BizError(ErrorCode.CAPTCHA_INVALID);
    await this.redisService.del(key);
  }

  /** 生成加减算式挑战，答案存 Redis（短 TTL） */
  async createChallenge() {
    const a = 1 + Math.floor(Math.random() * 9);
    const b = 1 + Math.floor(Math.random() * 9);
    const op = Math.random() > 0.5 ? '+' : '-';
    const left = op === '-' ? Math.max(a, b) : a;
    const right = op === '-' ? Math.min(a, b) : b;
    const answer = op === '+' ? left + right : left - right;
    const challengeId = randomBytes(16).toString('hex');
    await this.redisService.setex(
      RedisKey.captchaChallenge(challengeId),
      300,
      String(answer)
    );
    return {
      challengeId,
      question: `${left} ${op} ${right} = ?`,
      expiresIn: 300,
    };
  }

  /** 校验算式答案并签发一次性 captchaToken */
  async verifyChallenge(challengeId: string, answer: string) {
    const id = String(challengeId || '').trim();
    const ans = String(answer || '').trim();
    if (!id || !ans) {
      throw new BizError(ErrorCode.CAPTCHA_INVALID, '请完成验证码');
    }
    const key = RedisKey.captchaChallenge(id);
    const expected = await this.redisService.get(key);
    if (expected == null) {
      throw new BizError(ErrorCode.CAPTCHA_INVALID, '验证码已过期，请换一题');
    }
    await this.redisService.del(key);
    if (String(expected) !== ans) {
      throw new BizError(ErrorCode.CAPTCHA_INVALID, '验证码答案错误');
    }

    const mode = process.env.CAPTCHA_MODE || 'test';
    if (mode === 'test') {
      return {
        captchaToken: process.env.CAPTCHA_TEST_TOKEN || 'test-captcha-ok',
      };
    }
    const captchaToken = randomBytes(24).toString('hex');
    await this.redisService.setex(RedisKey.captcha(captchaToken), 600, '1');
    return { captchaToken };
  }
}
