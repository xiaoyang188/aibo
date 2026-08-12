import type { RouteRecordRaw } from 'vue-router';

/** 对齐 prototypes/admin · 租赁业务 */
const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:briefcase-business',
      order: 10,
      title: '租赁业务',
    },
    name: 'Lease',
    path: '/lease',
    children: [
      {
        name: 'Leads',
        path: '/lease/leads',
        component: () => import('#/views/aibo/leads/index.vue'),
        meta: {
          icon: 'lucide:user-plus',
          title: '留资线索',
        },
      },
      {
        name: 'MonthlyVolume',
        path: '/lease/monthly-volume',
        component: () => import('#/views/aibo/monthly-volume/index.vue'),
        meta: {
          icon: 'lucide:printer',
          title: '月打印量',
        },
      },
      {
        name: 'Sales',
        path: '/lease/sales',
        component: () => import('#/views/aibo/sales/index.vue'),
        meta: {
          icon: 'lucide:users',
          title: '商务列表',
        },
      },
      {
        name: 'Orders',
        path: '/lease/orders',
        component: () => import('#/views/aibo/orders/index.vue'),
        meta: {
          icon: 'lucide:file-text',
          title: '订单管理',
        },
      },
      {
        name: 'Customers',
        path: '/lease/customers',
        component: () => import('#/views/aibo/customers/index.vue'),
        meta: {
          icon: 'lucide:contact',
          title: '客户列表',
        },
      },
    ],
  },
];

export default routes;
