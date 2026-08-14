import { requestClient } from '#/api/request';

export interface DashboardOverview {
  leadsToday: number;
  leadsMonth: number;
  pendingOrders: number;
  ordersMonth: number;
  fulfillingOrders: number;
  ordersTotal: number;
  pendingLeads: number;
}

export interface DashboardHeader {
  pendingLeads: number;
  pendingOrders: number;
  fulfillingOrders: number;
}

export interface DashboardTrend {
  categories: string[];
  leads: number[];
  orders: number[];
}

export interface DashboardFunnelItem {
  name: string;
  value: number;
  color: string;
  rate?: number | null;
}

export interface DashboardLeadSourceItem {
  name: string;
  value: number;
}

export interface DashboardQueueItem {
  id: string;
  code: string;
  title: string;
  extra: string;
  status: string;
  statusLabel: string;
  createdAt?: string | Date;
}

export interface DashboardSummary {
  overview: DashboardOverview;
  header: DashboardHeader;
  trend: DashboardTrend;
  funnel: DashboardFunnelItem[];
  leadSources: DashboardLeadSourceItem[];
  queue: {
    leads: DashboardQueueItem[];
    orders: DashboardQueueItem[];
  };
}

export async function fetchDashboardSummary() {
  return requestClient.get<DashboardSummary>('/v1/admin/dashboard');
}
