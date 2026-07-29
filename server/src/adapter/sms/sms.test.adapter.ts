import { Provide, Scope, ScopeEnum } from '@midwayjs/core';
import { SmsPort } from './sms.port';

/** SMS_MODE=test：不调阿里云，仅打脱敏日志 */
@Provide()
@Scope(ScopeEnum.Singleton)
export class SmsTestAdapter implements SmsPort {
  async sendVerificationCode(phone: string, code: string, scene: string): Promise<void> {
    const masked = `${phone.slice(0, 3)}****${phone.slice(-4)}`;
    // 禁止打完整手机号；test 允许在日志看验证码便于联调
    console.info(
      JSON.stringify({
        level: 'info',
        msg: 'sms test mode (not sent to aliyun)',
        phone: masked,
        scene,
        code,
      })
    );
  }
}
