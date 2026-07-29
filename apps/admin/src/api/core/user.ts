import type { UserInfo } from '@vben/types';

import { requestClient } from '#/api/request';

interface AdminMe {
  userId: string;
  phoneMask: string;
  role?: string;
}

/**
 * 获取当前后台用户，并映射为 Vben UserInfo
 */
export async function getUserInfoApi() {
  const me = await requestClient.get<AdminMe>('/v1/admin/auth/me');
  const userInfo: UserInfo = {
    userId: me.userId,
    username: me.phoneMask,
    realName: me.phoneMask || '运营账号',
    avatar: '',
    desc: me.role || 'admin',
    homePath: '/workbench/dashboard',
    token: '',
    roles: [me.role || 'admin'],
  };
  return userInfo;
}
