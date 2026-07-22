/** 统一 API 响应 — 见 docs/platform-foundation/01-api-contract.md */
export interface ApiResponse<T = unknown> {
  code: number;
  msg: string;
  data: T;
  requestId: string;
}

/** 分页列表 data 结构 */
export interface PaginatedData<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** JWT access token 载荷（极简） */
export type TokenType = 'mp' | 'admin';

export interface JwtPayload {
  sub: string;
  type: TokenType;
  role?: string;
  iat?: number;
  exp?: number;
}

/** 业务成败判断：HTTP 200 时仍须检查 code */
export function isApiSuccess<T>(res: ApiResponse<T>): res is ApiResponse<T> & { code: 0 } {
  return res.code === 0;
}
