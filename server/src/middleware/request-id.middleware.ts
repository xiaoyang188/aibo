import { Middleware, IMiddleware } from '@midwayjs/core';
import { NextFunction, Context } from '@midwayjs/koa';
import { createRequestId } from '../common/api-response';

@Middleware()
export class RequestIdMiddleware implements IMiddleware<Context, NextFunction> {
  resolve() {
    return async (ctx: Context, next: NextFunction) => {
      const incoming = ctx.get('x-request-id');
      ctx.requestId =
        incoming && incoming.trim() ? incoming.trim() : createRequestId();
      ctx.set('X-Request-Id', ctx.requestId);
      return next();
    };
  }

  static getName(): string {
    return 'requestId';
  }
}
