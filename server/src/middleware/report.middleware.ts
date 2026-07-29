import { Middleware, IMiddleware } from '@midwayjs/core';
import { NextFunction, Context } from '@midwayjs/koa';

@Middleware()
export class ReportMiddleware implements IMiddleware<Context, NextFunction> {
  resolve() {
    return async (ctx: Context, next: NextFunction) => {
      const start = Date.now();
      try {
        const result = await next();
        ctx.logger.info(
          JSON.stringify({
            level: 'info',
            msg: 'request completed',
            requestId: ctx.requestId,
            method: ctx.method,
            path: ctx.path,
            status: ctx.status,
            durationMs: Date.now() - start,
          })
        );
        return result;
      } catch (err) {
        ctx.logger.error(
          JSON.stringify({
            level: 'error',
            msg: 'request failed',
            requestId: ctx.requestId,
            method: ctx.method,
            path: ctx.path,
            durationMs: Date.now() - start,
            err: err instanceof Error ? err.message : String(err),
          })
        );
        throw err;
      }
    };
  }

  static getName(): string {
    return 'report';
  }
}
