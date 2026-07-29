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
  [ErrorCode.FILE_TYPE]: '文件类型不允许',
  [ErrorCode.FILE_SIZE]: '文件大小超出限制',
  [ErrorCode.UNAUTHORIZED]: '未登录或登录已过期',
  [ErrorCode.TOKEN_EXPIRED]: '登录凭证已失效，请重新登录',
  [ErrorCode.WX_LOGIN_FAILED]: '微信登录失败，请重试',
  [ErrorCode.LOGIN_FAILED]: '账号或验证码错误',
  [ErrorCode.FORBIDDEN]: '无权限访问该资源',
  [ErrorCode.CROSS_USER]: '无法访问其他用户的数据',
  [ErrorCode.NOT_FOUND]: '资源不存在',
  [ErrorCode.INTERNAL]: '服务器内部错误，请稍后重试',
  [ErrorCode.SMS_UNAVAILABLE]: '短信服务暂时不可用',
  [ErrorCode.WX_UNAVAILABLE]: '微信服务暂时不可用',
  [ErrorCode.OSS_UNAVAILABLE]: '存储服务暂时不可用',
};
