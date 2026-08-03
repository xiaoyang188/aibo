/**
 * 工作台快捷入口配置。
 */
import type { WorkbenchQuickNavItem } from '@vben/common-ui';

export const quickNavItems: WorkbenchQuickNavItem[] = [
  {
    color: '#e18525',
    icon: 'lucide:user-plus',
    title: '留资线索',
    url: '/lease/leads',
  },
  {
    color: '#3fb27f',
    icon: 'lucide:file-text',
    title: '订单管理',
    url: '/lease/orders',
  },
  {
    color: '#1fdaca',
    icon: 'lucide:monitor',
    title: '设备管理',
    url: '/product/devices',
  },
  {
    color: '#bf0c2c',
    icon: 'lucide:users',
    title: '客户列表',
    url: '/lease/customers',
  },
  {
    color: '#4daf1bc9',
    icon: 'lucide:folder',
    title: '设备分类',
    url: '/product/device-categories',
  },
  {
    color: '#00d8ff',
    icon: 'lucide:map-pin',
    title: '区域配置',
    url: '/product/regions',
  },
];
