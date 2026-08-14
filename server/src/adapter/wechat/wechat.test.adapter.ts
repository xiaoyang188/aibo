import { createHash } from 'crypto';
import { Provide, Scope, ScopeEnum } from '@midwayjs/core';
import { WechatAuthPort } from './wechat.port';
import { isMobilePhone } from '../../common/crypto';
import { BizError } from '../../common/biz-error';
import { ErrorCode } from '../../common/error-codes';

/**
 * WECHAT_MODE=test：
 * - code 任意非空 → 稳定 openid
 * - decryptPhone 可用 plain:13800138000 形式，或直接传测试手机号到 bind 接口
 * - getPhoneNumberByCode：phoneCode = plain:手机号
 */
@Provide()
@Scope(ScopeEnum.Singleton)
export class WechatTestAdapter implements WechatAuthPort {
  async code2Session(code: string): Promise<{ openid: string; sessionKey: string }> {
    if (!code?.trim()) {
      throw new BizError(ErrorCode.WX_LOGIN_FAILED);
    }
    const openid = `otest_${createHash('sha1').update(code.trim()).digest('hex').slice(0, 16)}`;
    const sessionKey = createHash('sha256').update(`sk:${code}`).digest('base64').slice(0, 24);
    return { openid, sessionKey };
  }

  async decryptPhone(
    _sessionKey: string,
    encryptedData: string,
    _iv: string
  ): Promise<{ phone: string }> {
    if (encryptedData?.startsWith('plain:')) {
      const phone = encryptedData.slice('plain:'.length);
      if (!isMobilePhone(phone)) {
        throw new BizError(ErrorCode.VALIDATION, '手机号格式错误');
      }
      return { phone };
    }
    throw new BizError(
      ErrorCode.VALIDATION,
      'test 模式请使用 encryptedData=plain:手机号'
    );
  }

  async getPhoneNumberByCode(phoneCode: string): Promise<{ phone: string }> {
    if (phoneCode?.startsWith('plain:')) {
      const phone = phoneCode.slice('plain:'.length);
      if (!isMobilePhone(phone)) {
        throw new BizError(ErrorCode.VALIDATION, '手机号格式错误');
      }
      return { phone };
    }
    throw new BizError(
      ErrorCode.VALIDATION,
      'test 模式请使用 phoneCode=plain:手机号，或直接传 phone'
    );
  }

  async checkTextContent(_content: string, _openid: string): Promise<void> {
    /* test 模式仅依赖本地词库 */
  }
}
