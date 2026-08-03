import { requestClient } from '#/api/request';

export interface AdminNoticeItem {
  id: string;
  type: string;
  title: string;
  message: string;
  refType?: string | null;
  refId?: string | null;
  isRead: boolean;
  date: string;
  createdAt: string;
}

export interface AdminNoticeListResult {
  list: AdminNoticeItem[];
  unreadCount: number;
}

export async function fetchAdminNotices(limit = 20) {
  return requestClient.get<AdminNoticeListResult>('/v1/admin/notices', {
    params: { limit },
  });
}

export async function markAdminNoticeRead(id: string) {
  return requestClient.put<{ id: string; isRead: boolean }>(
    `/v1/admin/notices/${id}/read`,
  );
}

export async function markAllAdminNoticesRead() {
  return requestClient.put<{ ok: boolean }>('/v1/admin/notices/read-all');
}

export async function clearAdminNotices() {
  return requestClient.post<{ ok: boolean }>('/v1/admin/notices/clear');
}
