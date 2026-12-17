import { Catch } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import {
  MultipartInvalidFilenameError,
  MultipartInvalidFileTypeError,
} from '@midwayjs/upload';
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

    const anyErr = err as Error & { status?: number; cause?: unknown; code?: string };

    // Midway upload 扩展名 / MIME 白名单（须在落到 50001 之前映射）
    if (
      err instanceof MultipartInvalidFilenameError ||
      err instanceof MultipartInvalidFileTypeError ||
      anyErr.name === 'MultipartInvalidFilenameError' ||
      anyErr.name === 'MultipartInvalidFileTypeError'
    ) {
      ctx.status = 400;
      return fail(
        ErrorCode.FILE_TYPE,
        ErrorMessage[ErrorCode.FILE_TYPE],
        ctx.requestId || 'req_unknown'
      );
    }

    // 体积超限（raw-body / koa body / Apache 反代）
    if (
      anyErr.status === 413 ||
      anyErr.name === 'PayloadTooLargeError' ||
      (anyErr as { type?: string }).type === 'entity.too.large' ||
      /request entity too large|file size|exceeded.*size/i.test(err.message || '')
    ) {
      ctx.status = 400;
      return fail(
        ErrorCode.FILE_SIZE,
        ErrorMessage[ErrorCode.FILE_SIZE],
        ctx.requestId || 'req_unknown'
      );
    }

    // Midway / Joi 校验
    if (
      anyErr.name === 'MidwayValidationError' ||
      anyErr.name === 'ValidationError' ||
      anyErr.status === 422
    ) {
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
