export const RedisKey = {
  smsCode: (phone: string) => `sms:code:${phone}`,
  smsLimitPhone: (phone: string) => `sms:limit:phone:${phone}`,
  smsLimitIp: (ip: string) => `sms:limit:ip:${ip}`,
  smsFail: (phone: string) => `sms:fail:${phone}`,
  captcha: (token: string) => `captcha:token:${token}`,
  refresh: (token: string) => `refresh:${token}`,
  loginLockIp: (ip: string) => `login:lock:ip:${ip}`,
  wxSession: (id: string) => `wx:session:${id}`,
};
