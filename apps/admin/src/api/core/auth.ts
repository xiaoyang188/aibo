import { requestClient } from '#/api/request';

const TEST_CAPTCHA_TOKEN = 'test-captcha-ok';

export namespace AuthApi {
  export interface SmsLoginParams {
    phone: string;
    code: string;
  }

  export interface PasswordLoginParams {
    phone: string;
    password: string;
  }

  export interface LoginResult {
    accessToken: string;
    refreshToken: string;
    user: {
      id: string;
      phone: string;
      phoneMask: string;
      nickname?: string;
      role?: string;
    };
  }

  export interface SendSmsResult {
    debugCode?: string;
  }

  export interface RefreshTokenResult {
    accessToken: string;
    refreshToken?: string;
  }
}

/** 发送后台登录短信（test 模式可能返回 debugCode） */
export async function sendLoginSmsApi(phone: string) {
  return requestClient.post<AuthApi.SendSmsResult>('/v1/common/sms/send', {
    phone,
    captchaToken: TEST_CAPTCHA_TOKEN,
    scene: 'admin_login',
  });
}

/** 短信登录 */
export async function loginApi(data: AuthApi.SmsLoginParams) {
  return requestClient.post<AuthApi.LoginResult>(
    '/v1/admin/auth/sms-login',
    data,
  );
}

/** 手机号密码登录 */
export async function passwordLoginApi(data: AuthApi.PasswordLoginParams) {
  return requestClient.post<AuthApi.LoginResult>(
    '/v1/admin/auth/password-login',
    data,
  );
}

/**
 * 刷新 accessToken
 */
export async function refreshTokenApi(refreshToken: string) {
  return requestClient.post<AuthApi.RefreshTokenResult>(
    '/v1/common/auth/refresh',
    { refreshToken },
  );
}

/**
 * 退出登录
 */
export async function logoutApi(refreshToken?: string | null) {
  return requestClient.post('/v1/admin/auth/logout', {
    refreshToken: refreshToken || undefined,
  });
}

/**
 * 获取用户权限码（首发单运营账号：固定 admin，暂不接 RBAC）
 */
export async function getAccessCodesApi() {
  return Promise.resolve(['admin']);
}
