import { Catch, httpError } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { ErrorCode } from '../common/error-codes';
import { fail } from '../common/api-response';

@Catch(httpError.NotFoundError)
export class NotFoundFilter {
  async catch(_err: Error, ctx: Context) {
    ctx.status = 404;
    return fail(ErrorCode.NOT_FOUND, '资源不存在', ctx.requestId || 'req_unknown');
  }
}
