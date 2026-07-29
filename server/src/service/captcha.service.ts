import { Provide, Inject } from '@midwayjs/core';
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
}
