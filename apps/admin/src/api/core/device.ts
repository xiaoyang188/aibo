import { requestClient } from '#/api/request';

export interface DeviceCategory {
  id: string;
  name: string;
  sort: number;
  status: number;
  deviceCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DeviceCategoryPayload {
  name: string;
  sort?: number;
  status?: number;
}

export interface DeviceSpec {
  label: string;
  value: string;
}

export interface DeviceItem {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  monthlyRent: number;
  status: number;
  regions: string[];
  coverKey?: string | null;
  coverUrl?: string | null;
  detailHtml?: string | null;
  specs?: DeviceSpec[];
  createdAt?: string;
  updatedAt?: string;
}

export interface DeviceListResult {
  list: DeviceItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DevicePayload {
  name: string;
  categoryId: string;
  monthlyRent: number;
  status?: number;
  regions?: string[];
  coverKey?: string | null;
  coverUrl?: string | null;
  detailHtml?: string | null;
  specs?: DeviceSpec[];
}

export async function fetchDeviceCategories(enabledOnly = false) {
  const data = await requestClient.get<{ list: DeviceCategory[] }>(
    '/v1/admin/device-categories',
    { params: enabledOnly ? { enabledOnly: '1' } : undefined },
  );
  return data.list || [];
}

export async function fetchDeviceCategory(id: string) {
  return requestClient.get<DeviceCategory>(`/v1/admin/device-categories/${id}`);
}

export async function createDeviceCategory(payload: DeviceCategoryPayload) {
  return requestClient.post<DeviceCategory>(
    '/v1/admin/device-categories',
    payload,
  );
}

export async function updateDeviceCategory(
  id: string,
  payload: Partial<DeviceCategoryPayload>,
) {
  return requestClient.put<DeviceCategory>(
    `/v1/admin/device-categories/${id}`,
    payload,
  );
}

export async function fetchDevices(params: {
  categoryId?: string;
  status?: number | '';
  keyword?: string;
  page?: number;
  pageSize?: number;
}) {
  return requestClient.get<DeviceListResult>('/v1/admin/devices', {
    params: {
      categoryId: params.categoryId || undefined,
      status: params.status === '' || params.status == null ? undefined : params.status,
      keyword: params.keyword || undefined,
      page: params.page || 1,
      pageSize: params.pageSize || 20,
    },
  });
}

export async function fetchDevice(id: string) {
  return requestClient.get<DeviceItem>(`/v1/admin/devices/${id}`);
}

export async function createDevice(payload: DevicePayload) {
  return requestClient.post<DeviceItem>('/v1/admin/devices', payload);
}

export async function updateDevice(id: string, payload: Partial<DevicePayload>) {
  return requestClient.put<DeviceItem>(`/v1/admin/devices/${id}`, payload);
}

export async function setDeviceStatus(id: string, status: number) {
  return requestClient.post<DeviceItem>(`/v1/admin/devices/${id}/status`, {
    status,
  });
}

export async function uploadDeviceCover(file: File) {
  return requestClient.upload<{ key: string; url: string }>(
    '/v1/common/upload',
    { file, category: 'device' },
  );
}

export async function uploadAdminFile(file: File, category = 'common') {
  return requestClient.upload<{ key: string; url: string }>(
    '/v1/common/upload',
    { file, category },
  );
}
