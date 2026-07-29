import { Middleware, IMiddleware, Inject } from '@midwayjs/core';
import { NextFunction, Context } from '@midwayjs/koa';
import { JwtService } from '../service/jwt.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';

/** 任意有效登录态（mp / admin），用于 /v1/common/* 需登录接口 */
@Middleware()
export class LoginRequiredMiddleware implements IMiddleware<Context, NextFunction> {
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
      ctx.user = {
        userId: payload.sub,
        type: payload.type,
        role: payload.role,
      };
      return next();
    };
  }

  static getName(): string {
    return 'loginRequired';
  }
}
