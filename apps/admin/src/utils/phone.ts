import { z } from '@vben/common-ui';

export const MOBILE_PHONE_RE = /^1[3-9]\d{9}$/;

export function isMobilePhone(value: string) {
  return MOBILE_PHONE_RE.test(String(value || '').trim());
}

export const phoneInputProps = {
  maxlength: 11,
  placeholder: '请输入11位手机号',
};

export function requiredMobilePhone(message = '请输入正确手机号') {
  return z
    .string()
    .min(1, { message: '请输入手机号' })
    .regex(MOBILE_PHONE_RE, { message });
}

export function optionalMobilePhone(message = '请输入正确手机号') {
  return z
    .string()
    .optional()
    .refine((v) => !v || isMobilePhone(String(v)), { message });
}
