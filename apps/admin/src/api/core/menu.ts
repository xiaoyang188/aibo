import type { RouteRecordStringComponent } from '@vben/types';

/**
 * 前端权限模式不依赖后端菜单；保留空实现以免误调。
 */
export async function getAllMenusApi() {
  return [] as RouteRecordStringComponent[];
}
