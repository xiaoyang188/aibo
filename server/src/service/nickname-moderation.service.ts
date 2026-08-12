import { Provide, Inject, Init } from '@midwayjs/core';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { WechatAuthPort } from '../adapter/wechat/wechat.port';
import { WechatTestAdapter } from '../adapter/wechat/wechat.test.adapter';
import { WechatOfficialAdapter } from '../adapter/wechat/wechat.official.adapter';
import blocklistData from '../data/nickname-blocklist.json';

interface BlocklistData {
  contains?: string[];
}

/** 昵称合规：本地词库 + 微信内容安全（prod） */
@Provide()
export class NicknameModerationService {
  @Inject()
  wechatTestAdapter: WechatTestAdapter;

  @Inject()
  wechatOfficialAdapter: WechatOfficialAdapter;

  private contains: string[] = [];
  private wechat: WechatAuthPort;

  @Init()
  init() {
    const mode = process.env.WECHAT_MODE || 'test';
    this.wechat = mode === 'prod' ? this.wechatOfficialAdapter : this.wechatTestAdapter;
    const data = blocklistData as BlocklistData;
    this.contains = (data.contains || [])
      .map((x) => String(x).trim().toLowerCase())
      .filter(Boolean);
  }

  /** 去掉空格、符号、零宽字符，降低「拆字绕过」概率 */
  normalize(text: string): string {
    return String(text || '')
      .trim()
      .toLowerCase()
      .replace(/[\s\u200b\u00a0._\-·•/\\|@#￥%…&*（）()【】\[\]{}<>~`'"“”‘’+,，。!！?？:：;；]/g, '')
      .replace(/[0-9０-９]/g, '');
  }

  assertLocalSafe(nickname: string): void {
    const raw = String(nickname || '').trim();
    const normalized = this.normalize(raw);
    if (!raw) return;

    for (const term of this.contains) {
      if (!term) continue;
      if (raw.includes(term) || normalized.includes(term)) {
        throw new BizError(ErrorCode.VALIDATION, '昵称包含不当内容，请修改后重试');
      }
    }
  }

  /** 保存昵称前校验（本地必检，正式环境叠加微信内容安全） */
  async assertNicknameSafe(nickname: string, openid?: string | null): Promise<void> {
    const nick = String(nickname || '').trim();
    if (!nick) return;

    this.assertLocalSafe(nick);

    const mode = process.env.WECHAT_MODE || 'test';
    if (mode !== 'prod') return;

    if (!openid?.trim()) {
      throw new BizError(ErrorCode.WX_UNAVAILABLE, '无法完成昵称安全校验，请稍后重试');
    }

    await this.wechat.checkTextContent(nick, openid.trim());
  }
}
