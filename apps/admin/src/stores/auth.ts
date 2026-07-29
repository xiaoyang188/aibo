import { computed, ref } from 'vue';
import type { AdminUser } from '@/types/auth';

const ACCESS_TOKEN_KEY = 'aibo_admin_access_token';
const REFRESH_TOKEN_KEY = 'aibo_admin_refresh_token';
const USER_KEY = 'aibo_admin_user';

const accessToken = ref<string | null>(localStorage.getItem(ACCESS_TOKEN_KEY));
const refreshToken = ref<string | null>(localStorage.getItem(REFRESH_TOKEN_KEY));

function readStoredUser(): AdminUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AdminUser;
  } catch {
    return null;
  }
}

const user = ref<AdminUser | null>(readStoredUser());

export const isAuthenticated = computed(() => Boolean(accessToken.value));

export function getAccessToken(): string | null {
  return accessToken.value;
}

export function getRefreshToken(): string | null {
  return refreshToken.value;
}

export function getUser(): AdminUser | null {
  return user.value;
}

export function setAuthSession(payload: {
  accessToken: string;
  refreshToken: string;
  user: AdminUser;
}): void {
  accessToken.value = payload.accessToken;
  refreshToken.value = payload.refreshToken;
  user.value = payload.user;

  localStorage.setItem(ACCESS_TOKEN_KEY, payload.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, payload.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(payload.user));
}

export function clearAuthStorage(): void {
  accessToken.value = null;
  refreshToken.value = null;
  user.value = null;

  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function useAuthStore() {
  return {
    accessToken,
    refreshToken,
    user,
    isAuthenticated,
    setAuthSession,
    clearAuthStorage,
    getAccessToken,
    getRefreshToken,
  };
}
