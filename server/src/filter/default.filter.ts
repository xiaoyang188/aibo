import { Catch } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { ErrorCode, ErrorMessage } from '../common/error-codes';
import { BizError } from '../common/biz-error';
import { fail } from '../common/api-response';

@Catch()
export class DefaultErrorFilter {
  async catch(err: Error, ctx: Context) {
    if (err instanceof BizError) {
      ctx.status = err.httpStatus;
      return fail(err.code, err.message, ctx.requestId || 'req_unknown');
    }

    // Midway validate 错误
    const anyErr = err as Error & { status?: number; cause?: unknown };
    if (anyErr.name === 'MidwayValidationError' || anyErr.status === 422) {
      ctx.status = 400;
      return fail(
        ErrorCode.VALIDATION,
        err.message || ErrorMessage[ErrorCode.VALIDATION],
        ctx.requestId || 'req_unknown'
      );
    }

    ctx.logger.error(err);
    ctx.status = 500;
    return fail(
      ErrorCode.INTERNAL,
      ErrorMessage[ErrorCode.INTERNAL],
      ctx.requestId || 'req_unknown'
    );
  }
}
