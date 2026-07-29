import type { RouteRecordRaw } from 'vue-router';

/** 对齐 prototypes/admin/nav.js · 工作台 */
const routes: RouteRecordRaw[] = [
  {
    // 兼容旧书签 / 缓存偏好里的 /dashboard
    name: 'DashboardLegacyRedirect',
    path: '/dashboard',
    redirect: '/workbench/dashboard',
    meta: {
      hideInBreadcrumb: true,
      hideInMenu: true,
      hideInTab: true,
      title: 'Redirect',
    },
  },
  {
    meta: {
      icon: 'lucide:layout-dashboard',
      order: -10,
      title: '工作台',
    },
    name: 'Workbench',
    path: '/workbench',
    children: [
      {
        name: 'Dashboard',
        path: '/workbench/dashboard',
        component: () => import('#/views/aibo/dashboard/index.vue'),
        meta: {
          affixTab: true,
          icon: 'lucide:gauge',
          title: '数据看板',
        },
      },
    ],
  },
];

export default routes;
