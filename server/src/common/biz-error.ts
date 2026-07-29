import { ErrorMessage, ErrorCodeValue } from './error-codes';

/** 业务可预期错误，由 DefaultErrorFilter 映射为统一响应 */
export class BizError extends Error {
  code: ErrorCodeValue;
  httpStatus: number;

  constructor(
    code: ErrorCodeValue,
    msg?: string,
    httpStatus?: number
  ) {
    super(msg || ErrorMessage[code] || 'error');
    this.name = 'BizError';
    this.code = code;
    this.httpStatus = httpStatus ?? guessHttpStatus(code);
  }
}

function guessHttpStatus(code: number): number {
  if (code === 0) return 200;
  if (code >= 40100 && code < 40200) return 401;
  if (code >= 40300 && code < 40400) return 403;
  if (code >= 40400 && code < 40500) return 404;
  if (code >= 50300 && code < 50400) return 503;
  if (code >= 40000 && code < 40100) return 400;
  return 500;
}
