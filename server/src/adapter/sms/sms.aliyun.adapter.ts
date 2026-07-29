import { Provide, Scope, ScopeEnum } from '@midwayjs/core';
import { SmsPort } from './sms.port';
import { BizError } from '../../common/biz-error';
import { ErrorCode } from '../../common/error-codes';

/** SMS_MODE=prod：奠基期占位，待接入阿里云 SDK */
@Provide()
@Scope(ScopeEnum.Singleton)
export class SmsAliyunAdapter implements SmsPort {
  async sendVerificationCode(_phone: string, _code: string, _scene: string): Promise<void> {
    throw new BizError(
      ErrorCode.SMS_UNAVAILABLE,
      '阿里云短信尚未接入，请使用 SMS_MODE=test'
    );
  }
}
