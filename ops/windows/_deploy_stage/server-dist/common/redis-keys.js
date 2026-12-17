"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisKey = void 0;
exports.RedisKey = {
    smsCode: (phone) => `sms:code:${phone}`,
    smsLimitPhone: (phone) => `sms:limit:phone:${phone}`,
    smsLimitIp: (ip) => `sms:limit:ip:${ip}`,
    smsFail: (phone) => `sms:fail:${phone}`,
    captcha: (token) => `captcha:token:${token}`,
    captchaChallenge: (id) => `captcha:challenge:${id}`,
    refresh: (token) => `refresh:${token}`,
    loginLockIp: (ip) => `login:lock:ip:${ip}`,
    wxSession: (id) => `wx:session:${id}`,
    wxAccessToken: () => `wx:access_token`,
    mpLeadIp: (ip) => `mp:lead:ip:${ip}`,
    mpFeedbackIp: (ip) => `mp:feedback:ip:${ip}`,
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicmVkaXMta2V5cy5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3NyYy9jb21tb24vcmVkaXMta2V5cy50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7QUFBYSxRQUFBLFFBQVEsR0FBRztJQUN0QixPQUFPLEVBQUUsQ0FBQyxLQUFhLEVBQUUsRUFBRSxDQUFDLFlBQVksS0FBSyxFQUFFO0lBQy9DLGFBQWEsRUFBRSxDQUFDLEtBQWEsRUFBRSxFQUFFLENBQUMsbUJBQW1CLEtBQUssRUFBRTtJQUM1RCxVQUFVLEVBQUUsQ0FBQyxFQUFVLEVBQUUsRUFBRSxDQUFDLGdCQUFnQixFQUFFLEVBQUU7SUFDaEQsT0FBTyxFQUFFLENBQUMsS0FBYSxFQUFFLEVBQUUsQ0FBQyxZQUFZLEtBQUssRUFBRTtJQUMvQyxPQUFPLEVBQUUsQ0FBQyxLQUFhLEVBQUUsRUFBRSxDQUFDLGlCQUFpQixLQUFLLEVBQUU7SUFDcEQsZ0JBQWdCLEVBQUUsQ0FBQyxFQUFVLEVBQUUsRUFBRSxDQUFDLHFCQUFxQixFQUFFLEVBQUU7SUFDM0QsT0FBTyxFQUFFLENBQUMsS0FBYSxFQUFFLEVBQUUsQ0FBQyxXQUFXLEtBQUssRUFBRTtJQUM5QyxXQUFXLEVBQUUsQ0FBQyxFQUFVLEVBQUUsRUFBRSxDQUFDLGlCQUFpQixFQUFFLEVBQUU7SUFDbEQsU0FBUyxFQUFFLENBQUMsRUFBVSxFQUFFLEVBQUUsQ0FBQyxjQUFjLEVBQUUsRUFBRTtJQUM3QyxhQUFhLEVBQUUsR0FBRyxFQUFFLENBQUMsaUJBQWlCO0lBQ3RDLFFBQVEsRUFBRSxDQUFDLEVBQVUsRUFBRSxFQUFFLENBQUMsY0FBYyxFQUFFLEVBQUU7SUFDNUMsWUFBWSxFQUFFLENBQUMsRUFBVSxFQUFFLEVBQUUsQ0FBQyxrQkFBa0IsRUFBRSxFQUFFO0NBQ3JELENBQUMifQ==