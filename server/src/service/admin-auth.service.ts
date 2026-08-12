import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { SmsService } from './sms.service';
import { JwtService, TokenPair } from './jwt.service';
import { RedisService } from './redis.service';
import { RedisKey } from '../common/redis-keys';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import {
  encryptPhone,
  hashPassword,
  hashPhone,
  isMobilePhone,
  maskPhone,
  newId,
  verifyPassword,
} from '../common/crypto';

interface AdminRow extends RowDataPacket {
  id: string;
  phone_cipher: string;
  password_hash: string | null;
  role: string;
  status: number;
}

@Provide()
export class AdminAuthService {
  @Inject()
  mysqlService: MysqlService;

  @Inject()
  smsService: SmsService;

  @Inject()
  jwtService: JwtService;

  @Inject()
  redisService: RedisService;

  private async issueLoginResult(input: {
    userId: string;
    role: string;
    phone: string;
  }) {
    const tokens = await this.jwtService.issueTokenPair({
      userId: input.userId,
      type: 'admin',
      role: input.role,
    });
    return {
      tokens,
      user: {
        userId: input.userId,
        role: input.role,
        phoneMask: maskPhone(input.phone),
      },
    };
  }

  async smsLogin(input: {
    phone: string;
    code: string;
    ip: string;
  }): Promise<{ tokens: TokenPair; user: { userId: string; role: string; phoneMask: string } }> {
    const lockKey = RedisKey.loginLockIp(input.ip || 'unknown');
    if (await this.redisService.exists(lockKey)) {
      throw new BizError(ErrorCode.RATE_LIMIT);
    }

    try {
      await this.smsService.verifyAndConsume(input.phone, input.code);
    } catch (err) {
      const fails = await this.redisService.incr(`login:fail:ip:${input.ip || 'unknown'}`);
      if (fails === 1) {
        await this.redisService.expire(`login:fail:ip:${input.ip || 'unknown'}`, 900);
      }
      if (fails >= 5) {
        await this.redisService.setex(lockKey, 900, '1');
      }
      throw err;
    }

    const phoneHash = hashPhone(input.phone);
    const rows = await this.mysqlService.query<AdminRow[]>(
      'SELECT id, phone_cipher, password_hash, role, status FROM admin_user WHERE phone_hash = ? LIMIT 1',
      [phoneHash]
    );

    let userId: string;
    let role = 'operator';
    if (!rows.length) {
      // 奠基期：首次短信登录自动建运营账号（后续可改为后台邀请制）
      userId = newId('adm');
      await this.mysqlService.execute(
        `INSERT INTO admin_user (id, phone_cipher, phone_hash, role, status)
         VALUES (?, ?, ?, 'operator', 1)`,
        [userId, encryptPhone(input.phone), phoneHash]
      );
    } else {
      if (rows[0].status !== 1) {
        throw new BizError(ErrorCode.LOGIN_FAILED);
      }
      userId = rows[0].id;
      role = rows[0].role || 'operator';
    }

    return this.issueLoginResult({ userId, role, phone: input.phone });
  }

  async passwordLogin(input: {
    phone: string;
    password: string;
    ip: string;
  }): Promise<{ tokens: TokenPair; user: { userId: string; role: string; phoneMask: string } }> {
    if (!isMobilePhone(input.phone) || !input.password) {
      throw new BizError(ErrorCode.VALIDATION);
    }

    const lockKey = RedisKey.loginLockIp(input.ip || 'unknown');
    if (await this.redisService.exists(lockKey)) {
      throw new BizError(ErrorCode.RATE_LIMIT);
    }

    const phoneHash = hashPhone(input.phone);
    const rows = await this.mysqlService.query<AdminRow[]>(
      'SELECT id, phone_cipher, password_hash, role, status FROM admin_user WHERE phone_hash = ? LIMIT 1',
      [phoneHash]
    );

    const fail = async () => {
      const fails = await this.redisService.incr(`login:fail:ip:${input.ip || 'unknown'}`);
      if (fails === 1) {
        await this.redisService.expire(`login:fail:ip:${input.ip || 'unknown'}`, 900);
      }
      if (fails >= 5) {
        await this.redisService.setex(lockKey, 900, '1');
      }
      throw new BizError(ErrorCode.LOGIN_FAILED);
    };

    if (!rows.length || rows[0].status !== 1 || !rows[0].password_hash) {
      await fail();
    }

    const admin = rows[0];
    if (!verifyPassword(input.password, admin.password_hash as string)) {
      await fail();
    }

    return this.issueLoginResult({
      userId: admin.id,
      role: admin.role || 'operator',
      phone: input.phone,
    });
  }

  /** 创建或更新后台账号密码（运维种子用） */
  async upsertAdminWithPassword(input: {
    phone: string;
    password: string;
    role?: string;
  }) {
    if (!isMobilePhone(input.phone) || !input.password) {
      throw new BizError(ErrorCode.VALIDATION);
    }
    const phoneHash = hashPhone(input.phone);
    const passwordHash = hashPassword(input.password);
    const role = input.role || 'admin';
    const rows = await this.mysqlService.query<AdminRow[]>(
      'SELECT id FROM admin_user WHERE phone_hash = ? LIMIT 1',
      [phoneHash]
    );
    if (rows.length) {
      await this.mysqlService.execute(
        `UPDATE admin_user
         SET password_hash = ?, role = ?, status = 1, phone_cipher = ?, updated_at = NOW()
         WHERE id = ?`,
        [passwordHash, role, encryptPhone(input.phone), rows[0].id]
      );
      return { userId: rows[0].id, created: false };
    }
    const userId = newId('adm');
    await this.mysqlService.execute(
      `INSERT INTO admin_user (id, phone_cipher, phone_hash, password_hash, role, status)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [userId, encryptPhone(input.phone), phoneHash, passwordHash, role]
    );
    return { userId, created: true };
  }

  /**
   * 忘记密码：手机号 + 短信验证码重置密码。
   * 仅允许已存在且启用的后台账号；不自动开户。
   */
  async resetPasswordBySms(input: {
    phone: string;
    code: string;
    password: string;
    ip: string;
  }) {
    if (!isMobilePhone(input.phone)) {
      throw new BizError(ErrorCode.VALIDATION, '手机号格式错误');
    }
    const password = String(input.password || '');
    if (password.length < 6 || password.length > 64) {
      throw new BizError(ErrorCode.VALIDATION, '密码长度需为 6–64 位');
    }

    const lockKey = RedisKey.loginLockIp(input.ip || 'unknown');
    if (await this.redisService.exists(lockKey)) {
      throw new BizError(ErrorCode.RATE_LIMIT);
    }

    try {
      await this.smsService.verifyAndConsume(input.phone, input.code);
    } catch (err) {
      const fails = await this.redisService.incr(
        `login:fail:ip:${input.ip || 'unknown'}`
      );
      if (fails === 1) {
        await this.redisService.expire(
          `login:fail:ip:${input.ip || 'unknown'}`,
          900
        );
      }
      if (fails >= 5) {
        await this.redisService.setex(lockKey, 900, '1');
      }
      throw err;
    }

    const phoneHash = hashPhone(input.phone);
    const rows = await this.mysqlService.query<AdminRow[]>(
      'SELECT id, status FROM admin_user WHERE phone_hash = ? LIMIT 1',
      [phoneHash]
    );
    if (!rows.length) {
      throw new BizError(ErrorCode.VALIDATION, '该手机号未注册后台账号');
    }
    if (rows[0].status !== 1) {
      throw new BizError(ErrorCode.LOGIN_FAILED, '账号已停用，无法重置密码');
    }

    const passwordHash = hashPassword(password);
    await this.mysqlService.execute(
      `UPDATE admin_user SET password_hash = ?, updated_at = NOW() WHERE id = ?`,
      [passwordHash, rows[0].id]
    );
    return { ok: true };
  }

  async me(userId: string) {
    const rows = await this.mysqlService.query<AdminRow[]>(
      'SELECT id, phone_cipher, role, status FROM admin_user WHERE id = ? LIMIT 1',
      [userId]
    );
    if (!rows.length || rows[0].status !== 1) {
      throw new BizError(ErrorCode.UNAUTHORIZED);
    }
    let phoneMask = '***';
    try {
      const { decryptPhone, maskPhone: mask } = await import('../common/crypto');
      phoneMask = mask(decryptPhone(rows[0].phone_cipher));
    } catch {
      phoneMask = '***';
    }
    return {
      userId: rows[0].id,
      role: rows[0].role,
      phoneMask,
    };
  }

  async logout(refreshToken?: string) {
    if (refreshToken) {
      await this.jwtService.revokeRefresh(refreshToken);
    }
    return {};
  }
}
