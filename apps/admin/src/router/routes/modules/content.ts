import type { RouteRecordRaw } from 'vue-router';

/** 对齐 prototypes/admin · 内容运营 */
const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:newspaper',
      order: 30,
      title: '内容运营',
    },
    name: 'Content',
    path: '/content',
    children: [
      {
        name: 'HomeConfig',
        path: '/content/home-config',
        component: () => import('#/views/aibo/home-config/index.vue'),
        meta: { icon: 'lucide:home', title: '首页推荐' },
      },
      {
        name: 'SolutionCategories',
        path: '/content/solution-categories',
        component: () => import('#/views/aibo/solution-categories/index.vue'),
        meta: { icon: 'lucide:folder-tree', title: '行业分类' },
      },
      {
        name: 'Solutions',
        path: '/content/solutions',
        component: () => import('#/views/aibo/solutions/index.vue'),
        meta: { icon: 'lucide:layout-grid', title: '方案列表' },
      },
      {
        name: 'Ads',
        path: '/content/ads',
        component: () => import('#/views/aibo/ads/index.vue'),
        meta: { icon: 'lucide:image', title: '广告管理' },
      },
      {
        name: 'Articles',
        path: '/content/articles',
        component: () => import('#/views/aibo/articles/index.vue'),
        meta: { icon: 'lucide:book-open', title: '文章管理' },
      },
      {
        name: 'Pages',
        path: '/content/pages',
        component: () => import('#/views/aibo/pages/index.vue'),
        meta: { icon: 'lucide:file', title: '单页管理' },
      },
      {
        name: 'Messages',
        path: '/content/messages',
        component: () => import('#/views/aibo/messages/index.vue'),
        meta: { icon: 'lucide:bell', title: '站内信管理' },
      },
    ],
  },
];

export default routes;
