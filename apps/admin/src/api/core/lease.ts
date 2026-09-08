import { requestClient } from '#/api/request';

import type { LeadItem } from './lead';

export interface SalesItem {
  id: string;
  name: string;
  phone: string;
  regions: string[];
  status: number;
  leadCount?: number;
  orderCount?: number;
}

export interface RegionItem {
  id: string;
  name: string;
  cities: string[];
  status: number;
  salesCount?: number;
}

export interface CustomerOrderBrief {
  id: string;
  code: string;
  deviceSummary: string;
  salesName?: string | null;
  signedAt?: string | null;
  status: string;
  statusLabel: string;
  monthlyRent?: number | null;
}

export interface CustomerItem {
  id: string;
  name: string;
  type: 'contract' | 'mp_user';
  typeLabel: string;
  contactName?: string | null;
  phone?: string | null;
  city?: string | null;
  orderCount?: number;
  lastActiveAt?: string | null;
  orders?: CustomerOrderBrief[];
}

export interface OrderItem {
  id: string;
  code: string;
  customerId?: string | null;
  customerName: string;
  customerContactName?: string | null;
  customerPhone?: string | null;
  customerCity?: string | null;
  deviceSummary: string;
  salesName?: string | null;
  signedAt?: string | null;
  status: 'pending_install' | 'fulfilling' | 'done' | 'cancelled';
  statusLabel: string;
  leadId?: string | null;
  leadCode?: string;
  createSource?: 'contract' | 'manual';
  createSourceLabel?: string;
  contractNo?: string | null;
  monthlyRent?: number | null;
  leaseMonths?: number | null;
  contractUrl?: string | null;
  contractKey?: string | null;
  installProofUrl?: string | null;
  installProofKey?: string | null;
  installQty?: number | null;
  installedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export async function fetchSales(params?: {
  status?: number | '';
  keyword?: string;
}) {
  const data = await requestClient.get<{ list: SalesItem[] }>(
    '/v1/admin/sales',
    {
      params: {
        status:
          params?.status === '' || params?.status == null
            ? undefined
            : params.status,
        keyword: params?.keyword || undefined,
      },
    },
  );
  return data.list || [];
}

export async function fetchSalesPerson(id: string) {
  return requestClient.get<SalesItem>(`/v1/admin/sales/${id}`);
}

export async function fetchSalesRelations(id: string) {
  return requestClient.get<{
    sales: SalesItem;
    leads: LeadItem[];
    orders: OrderItem[];
  }>(`/v1/admin/sales/${id}/relations`);
}

export async function createSales(payload: {
  name: string;
  phone: string;
  regions?: string[];
  status?: number;
}) {
  return requestClient.post<SalesItem>('/v1/admin/sales', payload);
}

export async function updateSales(
  id: string,
  payload: Partial<{
    name: string;
    phone: string;
    regions: string[];
    status: number;
  }>,
) {
  return requestClient.put<SalesItem>(`/v1/admin/sales/${id}`, payload);
}

export async function deleteSales(id: string) {
  return requestClient.delete(`/v1/admin/sales/${id}`);
}

export async function fetchRegions(params?: {
  status?: number | '';
  keyword?: string;
}) {
  const data = await requestClient.get<{ list: RegionItem[] }>(
    '/v1/admin/regions',
    {
      params: {
        status:
          params?.status === '' || params?.status == null
            ? undefined
            : params.status,
        keyword: params?.keyword || undefined,
      },
    },
  );
  return data.list || [];
}

export async function fetchRegion(id: string) {
  return requestClient.get<RegionItem>(`/v1/admin/regions/${id}`);
}

export async function createRegion(payload: {
  name: string;
  cities?: string[];
  status?: number;
}) {
  return requestClient.post<RegionItem>('/v1/admin/regions', payload);
}

export async function updateRegion(
  id: string,
  payload: Partial<{ name: string; cities: string[]; status: number }>,
) {
  return requestClient.put<RegionItem>(`/v1/admin/regions/${id}`, payload);
}

export async function deleteRegion(id: string) {
  return requestClient.delete(`/v1/admin/regions/${id}`);
}

export async function fetchCustomers(params: {
  type?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}) {
  return requestClient.get<{
    list: CustomerItem[];
    total: number;
    page: number;
    pageSize: number;
  }>('/v1/admin/customers', {
    params: {
      type: params.type || undefined,
      keyword: params.keyword || undefined,
      page: params.page || 1,
      pageSize: params.pageSize || 20,
    },
  });
}

export async function fetchCustomer(id: string) {
  return requestClient.get<CustomerItem>(`/v1/admin/customers/${id}`);
}

export async function updateCustomer(
  id: string,
  payload: Partial<{
    name: string;
    contactName: string | null;
    phone: string | null;
    city: string | null;
  }>,
) {
  return requestClient.put<CustomerItem>(`/v1/admin/customers/${id}`, payload);
}

export async function fetchOrders(params: {
  status?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}) {
  return requestClient.get<{
    list: OrderItem[];
    total: number;
    page: number;
    pageSize: number;
  }>('/v1/admin/orders', {
    params: {
      status: params.status || undefined,
      keyword: params.keyword || undefined,
      page: params.page || 1,
      pageSize: params.pageSize || 20,
    },
  });
}

export async function fetchOrder(id: string) {
  return requestClient.get<OrderItem>(`/v1/admin/orders/${id}`);
}

export async function createOrder(payload: {
  customerId?: string | null;
  customerName: string;
  contactName?: string | null;
  phone?: string | null;
  city?: string | null;
  deviceSummary: string;
  salesName: string;
  signedAt?: string;
  monthlyRent?: number | null;
  leaseMonths?: number | null;
  contractNo?: string | null;
  leadId?: string | null;
}) {
  return requestClient.post<OrderItem>('/v1/admin/orders', payload);
}

export async function bindOrderSales(id: string, salesName: string) {
  return requestClient.put<OrderItem>(`/v1/admin/orders/${id}/sales`, {
    salesName,
  });
}

export async function submitOrderProof(
  id: string,
  payload: {
    proofUrl: string;
    proofKey?: string;
    installQty: number;
    installedAt?: string;
  },
) {
  return requestClient.post<OrderItem>(`/v1/admin/orders/${id}/proof`, payload, {
    timeout: 60_000,
  });
}

export async function setOrderStatus(
  id: string,
  status: Extract<OrderItem['status'], 'done' | 'cancelled'>,
) {
  return requestClient.post<OrderItem>(`/v1/admin/orders/${id}/status`, {
    status,
  });
}
