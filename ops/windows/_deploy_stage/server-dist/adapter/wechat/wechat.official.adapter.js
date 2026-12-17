"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WechatOfficialAdapter = void 0;
const crypto_1 = require("crypto");
const core_1 = require("@midwayjs/core");
const redis_service_1 = require("../../service/redis.service");
const redis_keys_1 = require("../../common/redis-keys");
const crypto_2 = require("../../common/crypto");
const biz_error_1 = require("../../common/biz-error");
const error_codes_1 = require("../../common/error-codes");
let WechatOfficialAdapter = class WechatOfficialAdapter {
    redisService;
    getCredentials() {
        const appId = (process.env.WECHAT_APP_ID || '').trim();
        const secret = (process.env.WECHAT_APP_SECRET || '').trim();
        if (!appId || !secret) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_UNAVAILABLE, '未配置 WECHAT_APP_ID / WECHAT_APP_SECRET');
        }
        return { appId, secret };
    }
    async getJson(url, init) {
        let res;
        try {
            res = await fetch(url, init);
        }
        catch {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_UNAVAILABLE);
        }
        let body = {};
        try {
            body = (await res.json());
        }
        catch {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_UNAVAILABLE, '微信接口响应异常');
        }
        return body;
    }
    async code2Session(code) {
        if (!code?.trim()) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_LOGIN_FAILED);
        }
        const { appId, secret } = this.getCredentials();
        const qs = new URLSearchParams({
            appid: appId,
            secret,
            js_code: code.trim(),
            grant_type: 'authorization_code',
        });
        const body = await this.getJson(`https://api.weixin.qq.com/sns/jscode2session?${qs.toString()}`);
        if (body.errcode) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_LOGIN_FAILED, body.errmsg || '微信登录失败，请重试');
        }
        if (!body.openid || !body.session_key) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_LOGIN_FAILED);
        }
        return {
            openid: String(body.openid),
            sessionKey: String(body.session_key),
        };
    }
    async decryptPhone(sessionKey, encryptedData, iv) {
        try {
            const sessionKeyBuf = Buffer.from(sessionKey, 'base64');
            const ivBuf = Buffer.from(iv, 'base64');
            const encryptedBuf = Buffer.from(encryptedData, 'base64');
            const decipher = (0, crypto_1.createDecipheriv)('aes-128-cbc', sessionKeyBuf, ivBuf);
            decipher.setAutoPadding(true);
            const decoded = Buffer.concat([
                decipher.update(encryptedBuf),
                decipher.final(),
            ]).toString('utf8');
            const data = JSON.parse(decoded);
            const phone = String(data.purePhoneNumber || data.phoneNumber || '').trim();
            if (!(0, crypto_2.isMobilePhone)(phone)) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '微信返回手机号无效');
            }
            return { phone };
        }
        catch (err) {
            if (err instanceof biz_error_1.BizError)
                throw err;
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_LOGIN_FAILED, '手机号解密失败');
        }
    }
    async getPhoneNumberByCode(phoneCode) {
        if (!phoneCode?.trim()) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '缺少手机号授权 code');
        }
        const accessToken = await this.getAccessToken();
        const body = await this.getJson(`https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=${encodeURIComponent(accessToken)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: phoneCode.trim() }),
        });
        if (body.errcode) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_LOGIN_FAILED, body.errmsg || '获取手机号失败');
        }
        const info = body.phone_info || {};
        const phone = String(info.purePhoneNumber || info.phoneNumber || '').trim();
        if (!(0, crypto_2.isMobilePhone)(phone)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '微信返回手机号无效');
        }
        return { phone };
    }
    async getAccessToken() {
        const cached = await this.redisService.get(redis_keys_1.RedisKey.wxAccessToken());
        if (cached)
            return cached;
        const { appId, secret } = this.getCredentials();
        const qs = new URLSearchParams({
            grant_type: 'client_credential',
            appid: appId,
            secret,
        });
        const body = await this.getJson(`https://api.weixin.qq.com/cgi-bin/token?${qs.toString()}`);
        if (body.errcode || !body.access_token) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_UNAVAILABLE, body.errmsg || '获取微信 access_token 失败');
        }
        const token = String(body.access_token);
        const expiresIn = Number(body.expires_in || 7200);
        const ttl = Math.max(60, Math.min(7000, expiresIn - 200));
        await this.redisService.setex(redis_keys_1.RedisKey.wxAccessToken(), ttl, token);
        return token;
    }
    /** 微信文本内容安全 v2：https://developers.weixin.qq.com/miniprogram/dev/server/API/sec-center/sec-check/api_msgseccheck.html */
    async checkTextContent(content, openid) {
        const text = String(content || '').trim();
        if (!text)
            return;
        const accessToken = await this.getAccessToken();
        const body = await this.getJson(`https://api.weixin.qq.com/wxa/msg_sec_check?access_token=${encodeURIComponent(accessToken)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                version: 2,
                openid,
                scene: 1,
                content: text,
            }),
        });
        if (body.errcode === 87014) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '昵称包含不当内容，请修改后重试');
        }
        if (body.errcode) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.WX_UNAVAILABLE, body.errmsg || '昵称安全校验失败，请稍后重试');
        }
        const suggest = body.result?.suggest;
        if (suggest === 'risky') {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '昵称包含不当内容，请修改后重试');
        }
        if (suggest === 'review') {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '昵称需人工审核，请更换后重试');
        }
    }
};
exports.WechatOfficialAdapter = WechatOfficialAdapter;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", redis_service_1.RedisService)
], WechatOfficialAdapter.prototype, "redisService", void 0);
exports.WechatOfficialAdapter = WechatOfficialAdapter = __decorate([
    (0, core_1.Provide)(),
    (0, core_1.Scope)(core_1.ScopeEnum.Singleton)
], WechatOfficialAdapter);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2VjaGF0Lm9mZmljaWFsLmFkYXB0ZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi9zcmMvYWRhcHRlci93ZWNoYXQvd2VjaGF0Lm9mZmljaWFsLmFkYXB0ZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7O0FBQUEsbUNBQTBDO0FBQzFDLHlDQUFtRTtBQUVuRSwrREFBMkQ7QUFDM0Qsd0RBQW1EO0FBQ25ELGdEQUFvRDtBQUNwRCxzREFBa0Q7QUFDbEQsMERBQXFEO0FBTTlDLElBQU0scUJBQXFCLEdBQTNCLE1BQU0scUJBQXFCO0lBRWhDLFlBQVksQ0FBZTtJQUVuQixjQUFjO1FBQ3BCLE1BQU0sS0FBSyxHQUFHLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxhQUFhLElBQUksRUFBRSxDQUFDLENBQUMsSUFBSSxFQUFFLENBQUM7UUFDdkQsTUFBTSxNQUFNLEdBQUcsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLGlCQUFpQixJQUFJLEVBQUUsQ0FBQyxDQUFDLElBQUksRUFBRSxDQUFDO1FBQzVELElBQUksQ0FBQyxLQUFLLElBQUksQ0FBQyxNQUFNLEVBQUUsQ0FBQztZQUN0QixNQUFNLElBQUksb0JBQVEsQ0FDaEIsdUJBQVMsQ0FBQyxjQUFjLEVBQ3hCLHVDQUF1QyxDQUN4QyxDQUFDO1FBQ0osQ0FBQztRQUNELE9BQU8sRUFBRSxLQUFLLEVBQUUsTUFBTSxFQUFFLENBQUM7SUFDM0IsQ0FBQztJQUVPLEtBQUssQ0FBQyxPQUFPLENBQUMsR0FBVyxFQUFFLElBQWtCO1FBQ25ELElBQUksR0FBYSxDQUFDO1FBQ2xCLElBQUksQ0FBQztZQUNILEdBQUcsR0FBRyxNQUFNLEtBQUssQ0FBQyxHQUFHLEVBQUUsSUFBSSxDQUFDLENBQUM7UUFDL0IsQ0FBQztRQUFDLE1BQU0sQ0FBQztZQUNQLE1BQU0sSUFBSSxvQkFBUSxDQUFDLHVCQUFTLENBQUMsY0FBYyxDQUFDLENBQUM7UUFDL0MsQ0FBQztRQUNELElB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