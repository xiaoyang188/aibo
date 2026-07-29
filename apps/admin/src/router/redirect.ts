import type { Router } from 'vue-router';

import { preferences } from '@vben/preferences';

/** 旧脚手架 / 缓存偏好里常见的失效首页，统一映射到业务工作台 */
const LEGACY_HOME_REDIRECTS: Record<string, string> = {
  '/dashboard': '/workbench/dashboard',
  '/analytics': '/workbench/dashboard',
  '/workspace': '/workbench/dashboard',
};

/**
 * 规范化登录回跳地址，避免跳到已删除的 /dashboard 等路径导致 404
 */
export function normalizeRedirectPath(path?: null | string): string {
  if (!path) return preferences.app.defaultHomePath;
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    decoded = path;
  }
  // 只取 path，忽略错误的 query 拼接
  const bare = decoded.split('?')[0]?.split('#')[0] || decoded;
  if (LEGACY_HOME_REDIRECTS[bare]) {
    return LEGACY_HOME_REDIRECTS[bare];
  }
  return decoded.startsWith('/') ? decoded : `/${decoded}`;
}

/**
 * 在已注册路由中解析可用回跳；不可用则回落首页
 */
export function resolveSafeRedirect(
  router: Router,
  candidates: Array<null | string | undefined>,
  fallback = preferences.app.defaultHomePath,
) {
  for (const candidate of candidates) {
    if (!candidate) continue;
    const normalized = normalizeRedirectPath(candidate);
    const resolved = router.resolve(normalized);
    if (resolved.name && resolved.name !== 'FallbackNotFound') {
      return { ...resolved, replace: true as const };
    }
  }
  return {
    ...router.resolve(normalizeRedirectPath(fallback)),
    replace: true as const,
  };
}
