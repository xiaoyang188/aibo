import { apiGet, apiPost } from '@/api/http';
import type { AdminUser, HealthResult, SendSmsResult, SmsLoginResult } from '@/types/auth';

const TEST_CAPTCHA_TOKEN = 'test-captcha-ok';

export async function sendLoginSms(phone: string): Promise<SendSmsResult> {
  return apiPost<SendSmsResult>('/v1/common/sms/send', {
    phone,
    captchaToken: TEST_CAPTCHA_TOKEN,
    scene: 'admin_login',
  });
}

export async function smsLogin(phone: string, code: string): Promise<SmsLoginResult> {
  return apiPost<SmsLoginResult>('/v1/admin/auth/sms-login', { phone, code });
}

export async function fetchMe(): Promise<AdminUser> {
  return apiGet<AdminUser>('/v1/admin/auth/me');
}

export async function logout(refreshToken?: string | null): Promise<void> {
  await apiPost<null>('/v1/admin/auth/logout', refreshToken ? { refreshToken } : undefined);
}

export async function fetchHealth(): Promise<HealthResult> {
  return apiGet<HealthResult>('/v1/common/health');
}
