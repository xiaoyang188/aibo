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
  hashPhone,
  maskPhone,
  newId,
} from '../common/crypto';

interface AdminRow extends RowDataPacket {
  id: string;
  phone_cipher: string;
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
      'SELECT id, phone_cipher, role, status FROM admin_user WHERE phone_hash = ? LIMIT 1',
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

    const tokens = await this.jwtService.issueTokenPair({
      userId,
      type: 'admin',
      role,
    });

    return {
      tokens,
      user: {
        userId,
        role,
        phoneMask: maskPhone(input.phone),
      },
    };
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
