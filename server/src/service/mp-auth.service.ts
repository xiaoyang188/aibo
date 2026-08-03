import { Provide, Inject, Init } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { JwtService, TokenPair } from './jwt.service';
import { RedisService } from './redis.service';
import { WechatAuthPort } from '../adapter/wechat/wechat.port';
import { WechatTestAdapter } from '../adapter/wechat/wechat.test.adapter';
import { WechatOfficialAdapter } from '../adapter/wechat/wechat.official.adapter';
import { RedisKey } from '../common/redis-keys';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import {
  encryptPhone,
  hashPhone,
  isMobilePhone,
  maskPhone,
  newId,
} from '../common/crypto';
import { randomBytes } from 'crypto';

interface MpRow extends RowDataPacket {
  id: string;
  openid: string;
  phone_cipher: string | null;
  nickname: string | null;
  status: number;
}

@Provide()
export class MpAuthService {
  @Inject()
  mysqlService: MysqlService;

  @Inject()
  jwtService: JwtService;

  @Inject()
  redisService: RedisService;

  @Inject()
  wechatTestAdapter: WechatTestAdapter;

  @Inject()
  wechatOfficialAdapter: WechatOfficialAdapter;

  private wechat: WechatAuthPort;

  @Init()
  async init() {
    const mode = process.env.WECHAT_MODE || 'test';
    this.wechat = mode === 'prod' ? this.wechatOfficialAdapter : this.wechatTestAdapter;
  }

  /** step1：code → 若已绑手机直接发 token；否则返回 needPhone + wxSessionId */
  async wxLogin(code: string): Promise<
    | { needPhone: false; tokens: TokenPair; user: Record<string, unknown> }
    | { needPhone: true; wxSessionId: string }
  > {
    let openid: string;
    let sessionKey: string;
    try {
      const session = await this.wechat.code2Session(code);
      openid = session.openid;
      sessionKey = session.sessionKey;
    } catch (err) {
      if (err instanceof BizError) throw err;
      throw new BizError(ErrorCode.WX_UNAVAILABLE);
    }

    const rows = await this.mysqlService.query<MpRow[]>(
      'SELECT id, openid, phone_cipher, nickname, status FROM mp_user WHERE openid = ? LIMIT 1',
      [openid]
    );

    if (rows.length && rows[0].phone_cipher && rows[0].status === 1) {
      const tokens = await this.jwtService.issueTokenPair({
        userId: rows[0].id,
        type: 'mp',
        role: 'user',
      });
      let phoneMask = '***';
      try {
        const { decryptPhone } = await import('../common/crypto');
        phoneMask = maskPhone(decryptPhone(rows[0].phone_cipher));
      } catch {
        /* ignore */
      }
      return {
        needPhone: false,
        tokens,
        user: {
          userId: rows[0].id,
          nickname: rows[0].nickname || '微信用户',
          phoneMask,
        },
      };
    }

    const wxSessionId = randomBytes(16).toString('hex');
    await this.redisService.setex(
      RedisKey.wxSession(wxSessionId),
      600,
      JSON.stringify({ openid, sessionKey, userId: rows[0]?.id || null })
    );
    return { needPhone: true, wxSessionId };
  }

  /** step2：绑定手机号后签发完整 token */
  async bindPhone(input: {
    wxSessionId: string;
    phone?: string;
    phoneCode?: string;
    encryptedData?: string;
    iv?: string;
  }): Promise<{ tokens: TokenPair; user: Record<string, unknown> }> {
    const raw = await this.redisService.get(RedisKey.wxSession(input.wxSessionId));
    if (!raw) {
      throw new BizError(ErrorCode.WX_LOGIN_FAILED, '微信会话已过期，请重新登录');
    }
    const session = JSON.parse(raw) as {
      openid: string;
      sessionKey: string;
      userId: string | null;
    };

    const isProd = (process.env.WECHAT_MODE || 'test') === 'prod';
    let phone = '';

    if (input.phoneCode?.trim()) {
      const decrypted = await this.wechat.getPhoneNumberByCode(input.phoneCode.trim());
      phone = decrypted.phone;
    } else if (input.encryptedData && input.iv) {
      const decrypted = await this.wechat.decryptPhone(
        session.sessionKey,
        input.encryptedData,
        input.iv
      );
      phone = decrypted.phone;
    } else if (input.phone?.trim()) {
      if (isProd) {
        throw new BizError(ErrorCode.VALIDATION, '请使用微信授权获取手机号');
      }
      phone = input.phone.trim();
    } else {
      throw new BizError(ErrorCode.VALIDATION, '缺少手机号授权信息');
    }

    if (!isMobilePhone(phone)) {
      throw new BizError(ErrorCode.VALIDATION, '手机号格式错误');
    }

    const phoneHash = hashPhone(phone);
    const phoneCipher = encryptPhone(phone);
    let userId = session.userId;

    if (userId) {
      await this.mysqlService.execute(
        `UPDATE mp_user SET phone_cipher = ?, phone_hash = ?, updated_at = NOW()
         WHERE id = ?`,
        [phoneCipher, phoneHash, userId]
      );
    } else {
      const exist = await this.mysqlService.query<MpRow[]>(
        'SELECT id FROM mp_user WHERE openid = ? LIMIT 1',
        [session.openid]
      );
      if (exist.length) {
        userId = exist[0].id;
        await this.mysqlService.execute(
          `UPDATE mp_user SET phone_cipher = ?, phone_hash = ?, updated_at = NOW()
           WHERE id = ?`,
          [phoneCipher, phoneHash, userId]
        );
      } else {
        userId = newId('mp');
        await this.mysqlService.execute(
          `INSERT INTO mp_user (id, openid, phone_cipher, phone_hash, nickname, status)
           VALUES (?, ?, ?, ?, '微信用户', 1)`,
          [userId, session.openid, phoneCipher, phoneHash]
        );
      }
    }

    await this.redisService.del(RedisKey.wxSession(input.wxSessionId));

    const tokens = await this.jwtService.issueTokenPair({
      userId: userId!,
      type: 'mp',
      role: 'user',
    });

    return {
      tokens,
      user: {
        userId,
        nickname: '微信用户',
        phoneMask: maskPhone(phone),
      },
    };
  }

  async profile(userId: string) {
    const rows = await this.mysqlService.query<MpRow[]>(
      'SELECT id, phone_cipher, nickname, status FROM mp_user WHERE id = ? LIMIT 1',
      [userId]
    );
    if (!rows.length || rows[0].status !== 1) {
      throw new BizError(ErrorCode.UNAUTHORIZED);
    }
    if (!rows[0].phone_cipher) {
      throw new BizError(ErrorCode.FORBIDDEN, '请先绑定手机号');
    }
    let phoneMask = '***';
    try {
      const { decryptPhone } = await import('../common/crypto');
      phoneMask = maskPhone(decryptPhone(rows[0].phone_cipher));
    } catch {
      /* ignore */
    }
    return {
      userId: rows[0].id,
      nickname: rows[0].nickname || '微信用户',
      phoneMask,
    };
  }

  /** 解密绑定手机号（供本人资源查询） */
  async getBoundPhone(userId: string): Promise<string> {
    const rows = await this.mysqlService.query<MpRow[]>(
      'SELECT phone_cipher, status FROM mp_user WHERE id = ? LIMIT 1',
      [userId]
    );
    if (!rows.length || rows[0].status !== 1) {
      throw new BizError(ErrorCode.UNAUTHORIZED);
    }
    if (!rows[0].phone_cipher) {
      throw new BizError(ErrorCode.VALIDATION, '请先绑定手机号');
    }
    const { decryptPhone } = await import('../common/crypto');
    try {
      const phone = decryptPhone(rows[0].phone_cipher);
      if (!isMobilePhone(phone)) {
        throw new BizError(ErrorCode.VALIDATION, '请先绑定手机号');
      }
      return phone;
    } catch (e) {
      if (e instanceof BizError) throw e;
      throw new BizError(ErrorCode.VALIDATION, '请先绑定手机号');
    }
  }
}
