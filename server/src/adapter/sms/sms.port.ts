export interface SmsPort {
  /** 发送验证码；test 模式可不真正下发 */
  sendVerificationCode(phone: string, code: string, scene: string): Promise<void>;
}

export const SMS_PORT = 'SmsPort';
