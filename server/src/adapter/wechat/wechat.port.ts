export interface WechatAuthPort {
  code2Session(code: string): Promise<{ openid: string; sessionKey: string }>;
  decryptPhone(
    sessionKey: string,
    encryptedData: string,
    iv: string
  ): Promise<{ phone: string }>;
  /** 新版 getPhoneNumber 返回的动态 code → 换取手机号 */
  getPhoneNumberByCode(phoneCode: string): Promise<{ phone: string }>;
}

export const WECHAT_AUTH_PORT = 'WechatAuthPort';
