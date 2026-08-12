import { Provide, Inject, Init } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { SmsPort } from '../adapter/sms/sms.port';
import { SmsTestAdapter } from '../adapter/sms/sms.test.adapter';
import { SmsAliyunAdapter } from '../adapter/sms/sms.aliyun.adapter';
import { RedisService } from './redis.service';
import { CaptchaService } from './captcha.service';
import { MysqlService } from './mysql.service';
import { RedisKey } from '../common/redis-keys';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { hashPhone, isMobilePhone, randomDigits } from '../common/crypto';

@Provide()
export class SmsService {
  @Inject()
  redisService: RedisService;

  @Inject()
  captchaService: CaptchaService;

  @Inject()
  mysqlService: MysqlService;

  @Inject()
  smsTestAdapter: SmsTestAdapter;

  @Inject()
  smsAliyunAdapter: SmsAliyunAdapter;

  private adapter: SmsPort;

  @Init()
  async init() {
    const mode = process.env.SMS_MODE || 'test';
    this.adapter = mode === 'prod' ? this.smsAliyunAdapter : this.smsTestAdapter;
  }

  /** 找回密码：必须是已存在且启用的后台账号（admin_user） */
  private async assertAdminAccountExists(phone: string) {
    const phoneHash = hashPhone(phone);
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      'SELECT id, status FROM admin_user WHERE phone_hash = ? LIMIT 1',
      [phoneHash]
    );
    if (!rows.length) {
      throw new BizError(ErrorCode.VALIDATION, '该手机号未注册后台账号');
    }
    if (Number(rows[0].status) !== 1) {
      throw new BizError(ErrorCode.VALIDATION, '账号已停用，无法重置密码');
    }
  }

  async sendAdminLoginCode(input: {
    phone: string;
    captchaToken: string;
    ip: string;
    scene?: string;
  }): Promise<{ debugCode?: string }> {
    const { phone, captchaToken, ip } = input;
    const scene = input.scene || 'admin_login';
    if (!isMobilePhone(phone)) {
      throw new BizError(ErrorCode.VALIDATION, '手机号格式错误');
    }
    await this.captchaService.assertValid(captchaToken);

    // 忘记密码发码前先校验后台账号，避免对未注册号滥发短信
    if (scene === 'admin_reset_password') {
      await this.assertAdminAccountExists(phone);
    }

    if (await this.redisService.exists(RedisKey.smsLimitPhone(phone))) {
      throw new BizError(ErrorCode.RATE_LIMIT);
    }

    const ipKey = RedisKey.smsLimitIp(ip || 'unknown');
    const ipCount = Number((await this.redisService.get(ipKey)) || '0');
    const ipLimit = Number(process.env.SMS_LIMIT_PER_IP_HOUR || '20');
    if (ipCount >= ipLimit) {
      throw new BizError(ErrorCode.RATE_LIMIT);
    }

    const len = Number(process.env.SMS_CODE_LENGTH || '6');
    const ttl = Number(process.env.SMS_CODE_TTL || '300');
    const code = randomDigits(len);

    await this.adapter.sendVerificationCode(phone, code, scene);
    await this.redisService.setex(RedisKey.smsCode(phone), ttl, code);
    await this.redisService.setex(RedisKey.smsLimitPhone(phone), 60, '1');
    if (ipCount === 0) {
      await this.redisService.setex(ipKey, 3600, '1');
    } else {
      await this.redisService.incr(ipKey);
    }

    const mode = process.env.SMS_MODE || 'test';
    return mode === 'test' ? { debugCode: code } : {};
  }

  async verifyAndConsume(phone: string, code: string): Promise<void> {
    if (!isMobilePhone(phone) || !code) {
      throw new BizError(ErrorCode.LOGIN_FAILED);
    }
    const key = RedisKey.smsCode(phone);
    const saved = await this.redisService.get(key);
    if (!saved || saved !== code) {
      const failKey = RedisKey.smsFail(phone);
      const fails = await this.redisService.incr(failKey);
      if (fails === 1) await this.redisService.expire(failKey, 900);
      if (fails >= 5) {
        await this.redisService.del(key);
      }
      throw new BizError(ErrorCode.LOGIN_FAILED);
    }
    await this.redisService.del(key, RedisKey.smsFail(phone));
  }
}
