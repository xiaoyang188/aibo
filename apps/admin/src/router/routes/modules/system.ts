import type { RouteRecordRaw } from 'vue-router';

/** 对齐 prototypes/admin · 系统设置 */
const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:settings',
      order: 40,
      title: '系统设置',
    },
    name: 'System',
    path: '/system',
    children: [
      {
        name: 'SiteConfig',
        path: '/system/site-config',
        component: () => import('#/views/aibo/site-config/index.vue'),
        meta: { icon: 'lucide:headset', title: '客服与站点' },
      },
      {
        name: 'Feedback',
        path: '/system/feedback',
        component: () => import('#/views/aibo/feedback/index.vue'),
        meta: { icon: 'lucide:message-square', title: '意见反馈' },
      },
      {
        name: 'ApiDocs',
        path: '/system/api-docs',
        component: () => import('#/views/aibo/api-docs/index.vue'),
        meta: { icon: 'lucide:code-2', title: '接口文档' },
      },
    ],
  },
];

export default routes;
