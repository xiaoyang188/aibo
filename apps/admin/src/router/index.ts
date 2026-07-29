import { createRouter, createWebHistory } from 'vue-router';
import { isAuthenticated } from '@/stores/auth';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/',
      component: () => import('@/layouts/AdminLayout.vue'),
      children: [
        {
          path: '',
          redirect: '/dashboard',
        },
        {
          path: 'dashboard',
          name: 'dashboard',
          component: () => import('@/views/DashboardView.vue'),
          meta: { title: '仪表盘' },
        },
        {
          path: 'leads',
          name: 'leads',
          component: () => import('@/views/PlaceholderView.vue'),
          meta: { title: '线索管理', placeholder: '线索模块占位，后续接入业务 API。' },
        },
        {
          path: 'system',
          name: 'system',
          component: () => import('@/views/PlaceholderView.vue'),
          meta: { title: '系统设置', placeholder: '系统模块占位，后续接入权限与配置。' },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/dashboard',
    },
  ],
});

router.beforeEach((to) => {
  if (to.meta.public) {
    if (to.name === 'login' && isAuthenticated.value) {
      return { name: 'dashboard' };
    }
    return true;
  }

  if (!isAuthenticated.value) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  return true;
});

export default router;
