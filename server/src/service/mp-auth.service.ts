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
import { UploadService } from './upload.service';
import { NicknameModerationService } from './nickname-moderation.service';
import { randomBytes } from 'crypto';

interface MpRow extends RowDataPacket {
  id: string;
  openid: string;
  phone_cipher: string | null;
  nickname: string | null;
  avatar_url: string | null;
  gender: number;
  birthday: string | null;
  status: number;
}

const GENDER_LABEL: Record<number, string> = {
  0: '保密',
  1: '男',
  2: '女',
};

function defaultMpNickname(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const suffix = (digits.slice(-4) || '0000').padStart(4, '0');
  return `矮萝卜${suffix}`;
}

function needsDefaultNickname(nickname: string | null | undefined): boolean {
  const nick = (nickname || '').trim();
  return !nick || nick === '微信用户';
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

  @Inject()
  uploadService: UploadService;

  @Inject()
  nicknameModerationService: NicknameModerationService;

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
      `SELECT id, openid, phone_cipher, nickname, avatar_url, gender, birthday, status
       FROM mp_user WHERE openid = ? LIMIT 1`,
      [openid]
    );

    if (rows.length && rows[0].phone_cipher && rows[0].status === 1) {
      const tokens = await this.jwtService.issueTokenPair({
        userId: rows[0].id,
        type: 'mp',
        role: 'user',
      });
      let phoneMask = '***';
      let phone = '';
      try {
        const { decryptPhone } = await import('../common/crypto');
        phone = decryptPhone(rows[0].phone_cipher!);
        phoneMask = maskPhone(phone);
      } catch {
        /* ignore */
      }
      const profile = await this.buildProfile(rows[0], phoneMask, phone);
      return {
        needPhone: false,
        tokens,
        user: profile,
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
    const defaultNick = defaultMpNickname(phone);
    let userId = session.userId;

    if (userId) {
      await this.mysqlService.execute(
        `UPDATE mp_user SET phone_cipher = ?, phone_hash = ?,
         nickname = CASE
           WHEN nickname IS NULL OR nickname = '' OR nickname = '微信用户' THEN ?
           ELSE nickname
         END,
         updated_at = NOW()
         WHERE id = ?`,
        [phoneCipher, phoneHash, defaultNick, userId]
      );
    } else {
      const exist = await this.mysqlService.query<MpRow[]>(
        'SELECT id, nickname FROM mp_user WHERE openid = ? LIMIT 1',
        [session.openid]
      );
      if (exist.length) {
        userId = exist[0].id;
        const nick = needsDefaultNickname(exist[0].nickname) ? defaultNick : exist[0].nickname;
        await this.mysqlService.execute(
          `UPDATE mp_user SET phone_cipher = ?, phone_hash = ?, nickname = ?, updated_at = NOW()
           WHERE id = ?`,
          [phoneCipher, phoneHash, nick, userId]
        );
      } else {
        userId = newId('mp');
        await this.mysqlService.execute(
          `INSERT INTO mp_user (id, openid, phone_cipher, phone_hash, nickname, status)
           VALUES (?, ?, ?, ?, ?, 1)`,
          [userId, session.openid, phoneCipher, phoneHash, defaultNick]
        );
      }
    }

    await this.redisService.del(RedisKey.wxSession(input.wxSessionId));

    const tokens = await this.jwtService.issueTokenPair({
      userId: userId!,
      type: 'mp',
      role: 'user',
    });

    const profileRows = await this.mysqlService.query<MpRow[]>(
      `SELECT id, phone_cipher, nickname, avatar_url, gender, birthday, status
       FROM mp_user WHERE id = ? LIMIT 1`,
      [userId]
    );

    return {
      tokens,
      user: await this.buildProfile(profileRows[0], maskPhone(phone)),
    };
  }

  private async buildProfile(row: MpRow, phoneMask: string, phone?: string) {
    const avatarUrl = row.avatar_url
      ? await this.uploadService.resolveUrl(row.avatar_url, row.avatar_url)
      : null;
    const birthday = row.birthday ? String(row.birthday).slice(0, 10) : '';
    let nickname = (row.nickname || '').trim();
    if (!nickname || nickname === '微信用户') {
      nickname = phone ? defaultMpNickname(phone) : '矮萝卜用户';
    }
    return {
      userId: row.id,
      nickname,
      avatarUrl,
      avatarKey: row.avatar_url || '',
      gender: row.gender ?? 0,
      genderLabel: GENDER_LABEL[row.gender ?? 0] || GENDER_LABEL[0],
      birthday,
      phoneMask,
    };
  }

  async profile(userId: string) {
    const rows = await this.mysqlService.query<MpRow[]>(
      `SELECT id, phone_cipher, nickname, avatar_url, gender, birthday, status
       FROM mp_user WHERE id = ? LIMIT 1`,
      [userId]
    );
    if (!rows.length || rows[0].status !== 1) {
      throw new BizError(ErrorCode.UNAUTHORIZED);
    }
    if (!rows[0].phone_cipher) {
      throw new BizError(ErrorCode.FORBIDDEN, '请先绑定手机号');
    }
    let phoneMask = '***';
    let phone = '';
    try {
      const { decryptPhone } = await import('../common/crypto');
      phone = decryptPhone(rows[0].phone_cipher);
      phoneMask = maskPhone(phone);
    } catch {
      /* ignore */
    }
    return this.buildProfile(rows[0], phoneMask, phone);
  }

  async updateProfile(
    userId: string,
    input: {
      nickname?: string;
      avatarKey?: string;
      gender?: number;
      birthday?: string | null;
    }
  ) {
    const rows = await this.mysqlService.query<
      (MpRow & RowDataPacket)[]
    >(
      'SELECT id, openid, status FROM mp_user WHERE id = ? LIMIT 1',
      [userId]
    );
    if (!rows.length || rows[0].status !== 1) {
      throw new BizError(ErrorCode.UNAUTHORIZED);
    }

    const fields: string[] = [];
    const params: unknown[] = [];

    if (input.nickname !== undefined) {
      const nick = String(input.nickname || '').trim();
      if (!nick) {
        throw new BizError(ErrorCode.VALIDATION, '昵称不能为空');
      }
      if (nick.length > 32) {
        throw new BizError(ErrorCode.VALIDATION, '昵称最多 32 个字符');
      }
      await this.nicknameModerationService.assertNicknameSafe(nick, rows[0].openid);
      fields.push('nickname = ?');
      params.push(nick);
    }

    if (input.avatarKey !== undefined) {
      const key = String(input.avatarKey || '').trim();
      if (key) {
        if (key.includes('..') || key.length > 512) {
          throw new BizError(ErrorCode.VALIDATION, '头像地址无效');
        }
        fields.push('avatar_url = ?');
        params.push(key);
      } else {
        fields.push('avatar_url = NULL');
      }
    }

    if (input.gender !== undefined) {
      const gender = Number(input.gender);
      if (![0, 1, 2].includes(gender)) {
        throw new BizError(ErrorCode.VALIDATION, '性别选项无效');
      }
      fields.push('gender = ?');
      params.push(gender);
    }

    if (input.birthday !== undefined) {
      const raw = input.birthday ? String(input.birthday).trim() : '';
      if (!raw) {
        fields.push('birthday = NULL');
      } else if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        throw new BizError(ErrorCode.VALIDATION, '生日格式应为 YYYY-MM-DD');
      } else {
        const date = new Date(`${raw}T00:00:00`);
        if (Number.isNaN(date.getTime()) || date > new Date()) {
          throw new BizError(ErrorCode.VALIDATION, '生日日期无效');
        }
        fields.push('birthday = ?');
        params.push(raw);
      }
    }

    if (!fields.length) {
      return this.profile(userId);
    }

    fields.push('updated_at = NOW()');
    params.push(userId);
    await this.mysqlService.execute(
      `UPDATE mp_user SET ${fields.join(', ')} WHERE id = ?`,
      params
    );
    return this.profile(userId);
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
