/**
 * 工作台看板占位数据。
 * 后端尚未提供 /v1/admin/dashboard 时使用；接入真实统计后替换为 API。
 */
import type {
  AnalysisOverviewItem,
  WorkbenchQuickNavItem,
  WorkbenchTodoItem,
  WorkbenchTrendItem,
} from '@vben/common-ui';

import {
  SvgBellIcon,
  SvgCakeIcon,
  SvgCardIcon,
  SvgDownloadIcon,
} from '@vben/icons';

/** true = 仍为演示占位，界面可提示「指标接入业务后将自动刷新」 */
export const DASHBOARD_USING_MOCK = true;

export const mockOverviewItems: AnalysisOverviewItem[] = [
  {
    icon: SvgCardIcon,
    title: '今日新增留资',
    totalTitle: '本月累计',
    totalValue: 128,
    value: 12,
  },
  {
    icon: SvgBellIcon,
    title: '待跟进订单',
    totalTitle: '本月订单',
    totalValue: 39,
    value: 8,
  },
  {
    icon: SvgCakeIcon,
    title: '履约中合同',
    totalTitle: '累计合同',
    totalValue: 210,
    value: 46,
  },
  {
    icon: SvgDownloadIcon,
    title: '本月成交额(万)',
    totalTitle: '年度成交(万)',
    totalValue: 186,
    value: 29,
  },
];

export const mockHeaderStats = [
  { label: '待办', value: '3/4' },
  { label: '待跟进', value: 8 },
  { label: '履约中', value: 46 },
];

export const mockQuickNavItems: WorkbenchQuickNavItem[] = [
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

export const mockTodoItems: WorkbenchTodoItem[] = [
  {
    completed: false,
    content: '深科意向 · 待分配商务跟进',
    date: '今日 18:00',
    title: '跟进 LD-20260720-001',
  },
  {
    completed: false,
    content: '装机完成需上传现场凭证',
    date: '明日',
    title: '上传 AO-20260718-008 凭证',
  },
  {
    completed: false,
    content: '首页 Banner 素材待确认上线',
    date: '本周',
    title: '审核「暑期租赁季」素材',
  },
  {
    completed: true,
    content: '合同已归档',
    date: '昨日',
    title: '复核 CT-20260717-003',
  },
];

export const mockTrendItems: WorkbenchTrendItem[] = [
  {
    avatar: 'svg:avatar-1',
    content: `新增留资 <a>LD-20260720-001</a> · 深圳 · 月印量 8000+`,
    date: '09:12',
    title: '系统',
  },
  {
    avatar: 'svg:avatar-2',
    content: `<a>陈商务</a> 跟进线索并关联客户 <a>深科办公</a>`,
    date: '10:26',
    title: '陈商务',
  },
  {
    avatar: 'svg:avatar-3',
    content: `订单 <a>AO-20260719-012</a> 状态变更为「待装机」`,
    date: '11:40',
    title: '履约',
  },
  {
    avatar: 'svg:avatar-4',
    content: `上架设备 <a>佳能 imageRUNNER 2425</a>`,
    date: '昨天',
    title: '运营',
  },
  {
    avatar: 'svg:avatar-1',
    content: `合同 <a>CT-20260717-003</a> 已归档`,
    date: '昨天',
    title: '系统',
  },
];

export const mockLeadsTrend = {
  categories: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
  leads: [9, 12, 8, 15, 11, 14, 12],
  orders: [3, 4, 2, 5, 4, 6, 5],
};

export const mockFunnel = [
  { name: '留资线索', value: 128, color: '#5ab1ef' },
  { name: '商务跟进', value: 74, color: '#b6a2de' },
  { name: '已签合同', value: 39, color: '#67e0e3' },
  { name: '装机完成', value: 31, color: '#2ec7c9' },
];

export const mockLeadSources = [
  { name: '小程序 · 清单', value: 52 },
  { name: '小程序 · 租机', value: 31 },
  { name: '官网 · 合作', value: 28 },
  { name: '其他', value: 17 },
];
