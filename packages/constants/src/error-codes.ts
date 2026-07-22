/** 错误码 — 见 docs/platform-foundation/references/error-codes.md */
export const ErrorCode = {
  OK: 0,

  // 400xx
  VALIDATION: 40001,
  CAPTCHA_INVALID: 40002,
  RATE_LIMIT: 40003,
  FILE_TYPE: 40004,
  FILE_SIZE: 40005,

  // 401xx
  UNAUTHORIZED: 40101,
  TOKEN_EXPIRED: 40102,
  WX_LOGIN_FAILED: 40103,
  LOGIN_FAILED: 40104,

  // 403xx
  FORBIDDEN: 40301,
  CROSS_USER: 40302,

  // 404xx
  NOT_FOUND: 40401,

  // 500xx
  INTERNAL: 50001,

  // 503xx
  SMS_UNAVAILABLE: 50301,
  WX_UNAVAILABLE: 50302,
  OSS_UNAVAILABLE: 50303,
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

/** API 路径前缀 */
export const ApiPrefix = {
  V1: '/v1',
  MP: '/v1/mp',
  ADMIN: '/v1/admin',
  WEB: '/v1/web',
  COMMON: '/v1/common',
  CALLBACK: '/v1/callback',
} as const;

/** 默认错误文案（与 error-codes.md 对齐） */
export const ErrorMessage: Record<number, string> = {
  [ErrorCode.OK]: 'ok',
  [ErrorCode.VALIDATION]: '参数校验失败',
  [ErrorCode.CAPTCHA_INVALID]: '验证码错误或已过期',
  [ErrorCode.RATE_LIMIT]: '请求过于频繁，请稍后再试',
  [ErrorCode.UNAUTHORIZED]: '未登录或登录已过期',
  [ErrorCode.FORBIDDEN]: '无权限访问该资源',
  [ErrorCode.INTERNAL]: '服务器内部错误，请稍后重试',
};
