import { requestClient } from '#/api/request';

export interface DashboardOverview {
  leadsToday: number;
  leadsMonth: number;
  pendingOrders: number;
  ordersMonth: number;
  fulfillingOrders: number;
  ordersTotal: number;
  monthDealWan: number;
  yearDealWan: number;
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
}

export interface DashboardLeadSourceItem {
  name: string;
  value: number;
}

export interface DashboardSummary {
  overview: DashboardOverview;
  header: DashboardHeader;
  trend: DashboardTrend;
  funnel: DashboardFunnelItem[];
  leadSources: DashboardLeadSourceItem[];
}

export async function fetchDashboardSummary() {
  return requestClient.get<DashboardSummary>('/v1/admin/dashboard');
}
