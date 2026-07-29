import { Provide, Scope, ScopeEnum, Inject } from '@midwayjs/core';
import * as jwt from 'jsonwebtoken';
import { randomBytes } from 'crypto';
import { RedisService } from './redis.service';
import { RedisKey } from '../common/redis-keys';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';

export type TokenType = 'mp' | 'admin';

export interface AccessPayload {
  sub: string;
  type: TokenType;
  role?: string;
  iat?: number;
  exp?: number;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number | null;
}

@Provide()
@Scope(ScopeEnum.Singleton)
export class JwtService {
  @Inject()
  redisService: RedisService;

  private secret(): string {
    const s = process.env.JWT_SECRET || '';
    if (s.length < 32) {
      // 本地可跑；生产必须配置足够长密钥
      return (s + '0123456789abcdef0123456789abcdef').slice(0, 32);
    }
    return s;
  }

  private accessDays(type: TokenType): number {
    const raw =
      type === 'mp'
        ? process.env.JWT_MP_ACCESS_DAYS
        : process.env.JWT_ADMIN_ACCESS_DAYS;
    const n = Number(raw ?? '0');
    return Number.isFinite(n) ? n : 0;
  }

  private refreshDays(): number {
    const n = Number(process.env.JWT_REFRESH_DAYS ?? '7');
    return Number.isFinite(n) && n > 0 ? n : 7;
  }

  signAccess(payload: Omit<AccessPayload, 'iat' | 'exp'>): {
    token: string;
    expiresIn: number | null;
  } {
    const days = this.accessDays(payload.type);
    const body: AccessPayload = { ...payload };
    const options: jwt.SignOptions = { algorithm: 'HS256' };
    let expiresIn: number | null = null;
    if (days > 0) {
      expiresIn = days * 86400;
      options.expiresIn = expiresIn;
    }
    const token = jwt.sign(body, this.secret(), options);
    return { token, expiresIn };
  }

  async issueTokenPair(input: {
    userId: string;
    type: TokenType;
    role?: string;
  }): Promise<TokenPair> {
    const { token: accessToken, expiresIn } = this.signAccess({
      sub: input.userId,
      type: input.type,
      role: input.role,
    });
    const refreshToken = randomBytes(32).toString('hex');
    const ttl = this.refreshDays() * 86400;
    await this.redisService.setex(
      RedisKey.refresh(refreshToken),
      ttl,
      JSON.stringify({
        userId: input.userId,
        type: input.type,
        role: input.role || '',
      })
    );
    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn,
    };
  }

  verifyAccess(token: string): AccessPayload {
    try {
      const payload = jwt.verify(token, this.secret(), {
        algorithms: ['HS256'],
      }) as AccessPayload;
      if (!payload?.sub || (payload.type !== 'mp' && payload.type !== 'admin')) {
        throw new BizError(ErrorCode.UNAUTHORIZED);
      }
      return payload;
    } catch (err) {
      if (err instanceof BizError) throw err;
      if (err instanceof jwt.TokenExpiredError) {
        throw new BizError(ErrorCode.TOKEN_EXPIRED);
      }
      throw new BizError(ErrorCode.UNAUTHORIZED);
    }
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const key = RedisKey.refresh(refreshToken);
    const raw = await this.redisService.get(key);
    if (!raw) throw new BizError(ErrorCode.UNAUTHORIZED);
    const data = JSON.parse(raw) as {
      userId: string;
      type: TokenType;
      role?: string;
    };
    await this.redisService.del(key);
    return this.issueTokenPair({
      userId: data.userId,
      type: data.type,
      role: data.role || undefined,
    });
  }

  async revokeRefresh(refreshToken: string): Promise<void> {
    if (refreshToken) await this.redisService.del(RedisKey.refresh(refreshToken));
  }
}
