export const RedisKey = {
  smsCode: (phone: string) => `sms:code:${phone}`,
  smsLimitPhone: (phone: string) => `sms:limit:phone:${phone}`,
  smsLimitIp: (ip: string) => `sms:limit:ip:${ip}`,
  smsFail: (phone: string) => `sms:fail:${phone}`,
  captcha: (token: string) => `captcha:token:${token}`,
  captchaChallenge: (id: string) => `captcha:challenge:${id}`,
  refresh: (token: string) => `refresh:${token}`,
  loginLockIp: (ip: string) => `login:lock:ip:${ip}`,
  wxSession: (id: string) => `wx:session:${id}`,
  wxAccessToken: () => `wx:access_token`,
  mpLeadIp: (ip: string) => `mp:lead:ip:${ip}`,
  mpFeedbackIp: (ip: string) => `mp:feedback:ip:${ip}`,
};
