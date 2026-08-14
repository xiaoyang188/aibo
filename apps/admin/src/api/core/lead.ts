import { requestClient } from '#/api/request';

export type LeadSource =
  | 'mp_list'
  | 'mp_device'
  | 'mp_rent'
  | 'web_coop'
  | 'admin';
export type LeadFollowStatus =
  | 'pending'
  | 'following'
  | 'contracted'
  | 'invalid';

export interface LeadDeviceItem {
  name: string;
  qty: number;
  monthlyRent?: number;
}

export interface LeadItem {
  id: string;
  code: string;
  source: LeadSource;
  sourceLabel: string;
  contactName: string;
  phone: string;
  city?: string | null;
  monthlyVolume?: string | null;
  industryNeed?: string | null;
  devices: LeadDeviceItem[];
  salesName?: string | null;
  followStatus: LeadFollowStatus;
  followStatusLabel: string;
  followNote?: string | null;
  readOnly: boolean;
  orderId?: string | null;
  orderCode?: string;
  orderStatus?: string;
  orderStatusLabel?: string;
  contractNo?: string | null;
  contractUrl?: string | null;
  contractKey?: string | null;
  monthlyRent?: number | null;
  leaseMonths?: number | null;
  signedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface LeadListResult {
  list: LeadItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface LeadFollowPayload {
  salesName?: string | null;
  followStatus?: Exclude<LeadFollowStatus, 'contracted'>;
  followNote?: string | null;
}

export interface LeadSignContractPayload {
  salesName?: string;
  contractUrl: string;
  contractKey?: string;
  contractNo?: string;
  signedAt?: string;
  monthlyRent: number;
  leaseMonths: number;
}

export interface LeadCreatePayload {
  source?: LeadSource;
  contactName: string;
  phone: string;
  city?: string | null;
  monthlyVolume?: string | null;
  industryNeed?: string | null;
  devices?: LeadDeviceItem[];
  salesName?: string | null;
  followNote?: string | null;
}

export async function fetchLeads(params: {
  source?: string;
  followStatus?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}) {
  return requestClient.get<LeadListResult>('/v1/admin/leads', {
    params: {
      source: params.source || undefined,
      followStatus: params.followStatus || undefined,
      keyword: params.keyword || undefined,
      page: params.page || 1,
      pageSize: params.pageSize || 20,
    },
  });
}

/** 下载线索 CSV（带当前筛选；绕过 JSON 拦截器） */
export async function exportLeadsCsv(params: {
  source?: string;
  followStatus?: string;
  keyword?: string;
  fields?: string[];
  mask?: boolean;
} = {}) {
  const { useAccessStore } = await import('@vben/stores');
  const { useAppConfig } = await import('@vben/hooks');
  const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);
  const accessStore = useAccessStore();
  const qs = new URLSearchParams();
  if (params.source) qs.set('source', params.source);
  if (params.followStatus) qs.set('followStatus', params.followStatus);
  if (params.keyword) qs.set('keyword', params.keyword);
  if (params.fields?.length) qs.set('fields', params.fields.join(','));
  qs.set('mask', params.mask === false ? '0' : '1');
  const url = `${apiURL}/v1/admin/leads/export?${qs.toString()}`;
  const res = await fetch(url, {
    headers: {
      Authorization: accessStore.accessToken
        ? `Bearer ${accessStore.accessToken}`
        : '',
    },
  });
  if (!res.ok) {
    throw new Error(`export failed: ${res.status}`);
  }
  const blob = await res.blob();
  const stamp = new Date().toISOString().slice(0, 10);
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = `leads-${stamp}.csv`;
  a.click();
  URL.revokeObjectURL(objectUrl);
}

export async function fetchLead(id: string) {
  return requestClient.get<LeadItem>(`/v1/admin/leads/${id}`);
}

export async function createLead(payload: LeadCreatePayload) {
  return requestClient.post<LeadItem>('/v1/admin/leads', payload);
}

export async function followLead(id: string, payload: LeadFollowPayload) {
  return requestClient.put<LeadItem>(`/v1/admin/leads/${id}/follow`, payload);
}

export async function signLeadContract(
  id: string,
  payload: LeadSignContractPayload,
) {
  return requestClient.put<LeadItem>(
    `/v1/admin/leads/${id}/sign-contract`,
    payload,
  );
}
