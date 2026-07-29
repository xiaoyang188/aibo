export interface AdminUser {
  id: string;
  phone: string;
  phoneMask: string;
  nickname?: string;
  role?: string;
}

export interface SmsLoginResult {
  accessToken: string;
  refreshToken: string;
  user: AdminUser;
}

export interface SendSmsResult {
  debugCode?: string;
}

export interface HealthResult {
  status: string;
  timestamp?: string;
  uptime?: number;
}
