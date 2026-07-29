export interface WechatAuthPort {
  code2Session(code: string): Promise<{ openid: string; sessionKey: string }>;
  decryptPhone(
    sessionKey: string,
    encryptedData: string,
    iv: string
  ): Promise<{ phone: string }>;
}

export const WECHAT_AUTH_PORT = 'WechatAuthPort';
