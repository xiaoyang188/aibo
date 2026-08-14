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

export interface DeviceGalleryItem {
  type: 'image' | 'video';
  key?: string | null;
  url: string;
  posterKey?: string | null;
  posterUrl?: string | null;
}

export interface DeviceVideo {
  key?: string | null;
  url: string;
  posterKey?: string | null;
  posterUrl?: string | null;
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
  gallery?: DeviceGalleryItem[];
  video?: DeviceVideo | null;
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
  gallery?: DeviceGalleryItem[];
  video?: DeviceVideo | null;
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

export async function deleteDeviceCategory(id: string) {
  return requestClient.delete(`/v1/admin/device-categories/${id}`);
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

export async function deleteDevice(id: string) {
  return requestClient.delete(`/v1/admin/devices/${id}`);
}

export async function uploadDeviceCover(file: File) {
  return requestClient.upload<{ key: string; url: string }>(
    '/v1/common/upload',
    { file, category: 'device' },
    { timeout: 120_000 },
  );
}

/** 后台通用上传；视频默认 10 分钟超时，避免大文件被 10s 默认超时打断 */
export async function uploadAdminFile(
  file: File,
  category = 'common',
  options?: { timeout?: number },
) {
  const isVideo =
    (file.type || '').startsWith('video/') ||
    /\.(mp4|webm|ogg|ogv|mov|m4v)$/i.test(file.name || '');
  return requestClient.upload<{ key: string; url: string }>(
    '/v1/common/upload',
    { file, category },
    {
      timeout: options?.timeout ?? (isVideo ? 600_000 : 120_000),
    },
  );
}
