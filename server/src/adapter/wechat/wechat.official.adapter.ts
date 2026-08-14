import { createDecipheriv } from 'crypto';
import { Provide, Scope, ScopeEnum, Inject } from '@midwayjs/core';
import { WechatAuthPort } from './wechat.port';
import { RedisService } from '../../service/redis.service';
import { RedisKey } from '../../common/redis-keys';
import { isMobilePhone } from '../../common/crypto';
import { BizError } from '../../common/biz-error';
import { ErrorCode } from '../../common/error-codes';

type WxJson = Record<string, any>;

@Provide()
@Scope(ScopeEnum.Singleton)
export class WechatOfficialAdapter implements WechatAuthPort {
  @Inject()
  redisService: RedisService;

  private getCredentials() {
    const appId = (process.env.WECHAT_APP_ID || '').trim();
    const secret = (process.env.WECHAT_APP_SECRET || '').trim();
    if (!appId || !secret) {
      throw new BizError(
        ErrorCode.WX_UNAVAILABLE,
        '未配置 WECHAT_APP_ID / WECHAT_APP_SECRET'
      );
    }
    return { appId, secret };
  }

  private async getJson(url: string, init?: RequestInit): Promise<WxJson> {
    let res: Response;
    try {
      res = await fetch(url, init);
    } catch {
      throw new BizError(ErrorCode.WX_UNAVAILABLE);
    }
    let body: WxJson = {};
    try {
      body = (await res.json()) as WxJson;
    } catch {
      throw new BizError(ErrorCode.WX_UNAVAILABLE, '微信接口响应异常');
    }
    return body;
  }

  async code2Session(code: string): Promise<{ openid: string; sessionKey: string }> {
    if (!code?.trim()) {
      throw new BizError(ErrorCode.WX_LOGIN_FAILED);
    }
    const { appId, secret } = this.getCredentials();
    const qs = new URLSearchParams({
      appid: appId,
      secret,
      js_code: code.trim(),
      grant_type: 'authorization_code',
    });
    const body = await this.getJson(
      `https://api.weixin.qq.com/sns/jscode2session?${qs.toString()}`
    );
    if (body.errcode) {
      throw new BizError(
        ErrorCode.WX_LOGIN_FAILED,
        body.errmsg || '微信登录失败，请重试'
      );
    }
    if (!body.openid || !body.session_key) {
      throw new BizError(ErrorCode.WX_LOGIN_FAILED);
    }
    return {
      openid: String(body.openid),
      sessionKey: String(body.session_key),
    };
  }

  async decryptPhone(
    sessionKey: string,
    encryptedData: string,
    iv: string
  ): Promise<{ phone: string }> {
    try {
      const sessionKeyBuf = Buffer.from(sessionKey, 'base64');
      const ivBuf = Buffer.from(iv, 'base64');
      const encryptedBuf = Buffer.from(encryptedData, 'base64');
      const decipher = createDecipheriv('aes-128-cbc', sessionKeyBuf, ivBuf);
      decipher.setAutoPadding(true);
      const decoded = Buffer.concat([
        decipher.update(encryptedBuf),
        decipher.final(),
      ]).toString('utf8');
      const data = JSON.parse(decoded) as WxJson;
      const phone = String(data.purePhoneNumber || data.phoneNumber || '').trim();
      if (!isMobilePhone(phone)) {
        throw new BizError(ErrorCode.VALIDATION, '微信返回手机号无效');
      }
      return { phone };
    } catch (err) {
      if (err instanceof BizError) throw err;
      throw new BizError(ErrorCode.WX_LOGIN_FAILED, '手机号解密失败');
    }
  }

  async getPhoneNumberByCode(phoneCode: string): Promise<{ phone: string }> {
    if (!phoneCode?.trim()) {
      throw new BizError(ErrorCode.VALIDATION, '缺少手机号授权 code');
    }
    const accessToken = await this.getAccessToken();
    const body = await this.getJson(
      `https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: phoneCode.trim() }),
      }
    );
    if (body.errcode) {
      throw new BizError(
        ErrorCode.WX_LOGIN_FAILED,
        body.errmsg || '获取手机号失败'
      );
    }
    const info = body.phone_info || {};
    const phone = String(info.purePhoneNumber || info.phoneNumber || '').trim();
    if (!isMobilePhone(phone)) {
      throw new BizError(ErrorCode.VALIDATION, '微信返回手机号无效');
    }
    return { phone };
  }

  private async getAccessToken(): Promise<string> {
    const cached = await this.redisService.get(RedisKey.wxAccessToken());
    if (cached) return cached;

    const { appId, secret } = this.getCredentials();
    const qs = new URLSearchParams({
      grant_type: 'client_credential',
      appid: appId,
      secret,
    });
    const body = await this.getJson(
      `https://api.weixin.qq.com/cgi-bin/token?${qs.toString()}`
    );
    if (body.errcode || !body.access_token) {
      throw new BizError(
        ErrorCode.WX_UNAVAILABLE,
        body.errmsg || '获取微信 access_token 失败'
      );
    }
    const token = String(body.access_token);
    const expiresIn = Number(body.expires_in || 7200);
    const ttl = Math.max(60, Math.min(7000, expiresIn - 200));
    await this.redisService.setex(RedisKey.wxAccessToken(), ttl, token);
    return token;
  }

  /** 微信文本内容安全 v2：https://developers.weixin.qq.com/miniprogram/dev/server/API/sec-center/sec-check/api_msgseccheck.html */
  async checkTextContent(content: string, openid: string): Promise<void> {
    const text = String(content || '').trim();
    if (!text) return;

    const accessToken = await this.getAccessToken();
    const body = await this.getJson(
      `https://api.weixin.qq.com/wxa/msg_sec_check?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: 2,
          openid,
          scene: 1,
          content: text,
        }),
      }
    );

    if (body.errcode === 87014) {
      throw new BizError(ErrorCode.VALIDATION, '昵称包含不当内容，请修改后重试');
    }
    if (body.errcode) {
      throw new BizError(
        ErrorCode.WX_UNAVAILABLE,
        body.errmsg || '昵称安全校验失败，请稍后重试'
      );
    }

    const suggest = body.result?.suggest;
    if (suggest === 'risky') {
      throw new BizError(ErrorCode.VALIDATION, '昵称包含不当内容，请修改后重试');
    }
    if (suggest === 'review') {
      throw new BizError(ErrorCode.VALIDATION, '昵称需人工审核，请更换后重试');
    }
  }
}
