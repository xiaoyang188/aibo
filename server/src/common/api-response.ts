import { randomBytes } from 'crypto';

export interface ApiResponse<T = unknown> {
  code: number;
  msg: string;
  data: T;
  requestId: string;
}

export function createRequestId(): string {
  return `req_${randomBytes(8).toString('hex')}`;
}

export function ok<T>(data: T, requestId: string, msg = 'ok'): ApiResponse<T> {
  return { code: 0, msg, data, requestId };
}

export function fail(
  code: number,
  msg: string,
  requestId: string
): ApiResponse<null> {
  return { code, msg, data: null, requestId };
}
