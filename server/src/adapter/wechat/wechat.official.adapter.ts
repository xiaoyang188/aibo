import { Provide, Scope, ScopeEnum } from '@midwayjs/core';
import { WechatAuthPort } from './wechat.port';
import { BizError } from '../../common/biz-error';
import { ErrorCode } from '../../common/error-codes';

/** 正式微信：奠基期占位，配置 AppId 后可再接 jscode2session */
@Provide()
@Scope(ScopeEnum.Singleton)
export class WechatOfficialAdapter implements WechatAuthPort {
  async code2Session(_code: string): Promise<{ openid: string; sessionKey: string }> {
    throw new BizError(
      ErrorCode.WX_UNAVAILABLE,
      '微信正式登录尚未接入，请使用 WECHAT_MODE=test'
    );
  }

  async decryptPhone(): Promise<{ phone: string }> {
    throw new BizError(ErrorCode.WX_UNAVAILABLE, '微信手机号解密尚未接入');
  }
}
