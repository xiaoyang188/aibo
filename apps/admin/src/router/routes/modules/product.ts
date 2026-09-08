import type { RouteRecordRaw } from 'vue-router';

/** 对齐 prototypes/admin · 商品配置 */
const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:package',
      order: 20,
      title: '设备管理',
    },
    name: 'Product',
    path: '/product',
    children: [
      {
        name: 'DeviceCategories',
        path: '/product/device-categories',
        component: () => import('#/views/aibo/device-categories/index.vue'),
        meta: {
          icon: 'lucide:folder',
          title: '设备分类',
        },
      },
      {
        name: 'Devices',
        path: '/product/devices',
        component: () => import('#/views/aibo/devices/index.vue'),
        meta: {
          icon: 'lucide:monitor',
          title: '设备列表',
        },
      },
      {
        name: 'Regions',
        path: '/product/regions',
        component: () => import('#/views/aibo/regions/index.vue'),
        meta: {
          icon: 'lucide:map-pin',
          title: '区域配置',
        },
      },
    ],
  },
];

export default routes;
