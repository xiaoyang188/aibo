import { Middleware, IMiddleware, Inject } from '@midwayjs/core';
import { NextFunction, Context } from '@midwayjs/koa';
import { JwtService, TokenType } from '../service/jwt.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';

export interface AuthUser {
  userId: string;
  type: TokenType;
  role?: string;
}

@Middleware()
export class AuthMiddleware implements IMiddleware<Context, NextFunction> {
  @Inject()
  jwtService: JwtService;

  resolve() {
    return async (ctx: Context, next: NextFunction) => {
      const header = ctx.get('authorization') || '';
      const m = header.match(/^Bearer\s+(.+)$/i);
      if (!m) {
        throw new BizError(ErrorCode.UNAUTHORIZED);
      }
      const payload = this.jwtService.verifyAccess(m[1].trim());
      const path = ctx.path || '';

      if (path.startsWith('/v1/admin') && payload.type !== 'admin') {
        throw new BizError(ErrorCode.FORBIDDEN);
      }
      if (path.startsWith('/v1/mp') && payload.type !== 'mp') {
        throw new BizError(ErrorCode.FORBIDDEN);
      }

      ctx.user = {
        userId: payload.sub,
        type: payload.type,
        role: payload.role,
      };
      return next();
    };
  }

  static getName(): string {
    return 'auth';
  }
}
