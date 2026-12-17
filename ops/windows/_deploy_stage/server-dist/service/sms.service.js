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
exports.SmsService = void 0;
const core_1 = require("@midwayjs/core");
const sms_test_adapter_1 = require("../adapter/sms/sms.test.adapter");
const sms_aliyun_adapter_1 = require("../adapter/sms/sms.aliyun.adapter");
const redis_service_1 = require("./redis.service");
const captcha_service_1 = require("./captcha.service");
const mysql_service_1 = require("./mysql.service");
const redis_keys_1 = require("../common/redis-keys");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
let SmsService = class SmsService {
    redisService;
    captchaService;
    mysqlService;
    smsTestAdapter;
    smsAliyunAdapter;
    adapter;
    async init() {
        const mode = process.env.SMS_MODE || 'test';
        this.adapter = mode === 'prod' ? this.smsAliyunAdapter : this.smsTestAdapter;
    }
    /** 找回密码：必须是已存在且启用的后台账号（admin_user） */
    async assertAdminAccountExists(phone) {
        const phoneHash = (0, crypto_1.hashPhone)(phone);
        const rows = await this.mysqlService.query('SELECT id, status FROM admin_user WHERE phone_hash = ? LIMIT 1', [phoneHash]);
        if (!rows.length) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '该手机号未注册后台账号');
        }
        if (Number(rows[0].status) !== 1) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '账号已停用，无法重置密码');
        }
    }
    async sendAdminLoginCode(input) {
        const { phone, captchaToken, ip } = input;
        const scene = input.scene || 'admin_login';
        if (!(0, crypto_1.isMobilePhone)(phone)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '手机号格式错误');
        }
        await this.captchaService.assertValid(captchaToken);
        // 忘记密码发码前先校验后台账号，避免对未注册号滥发短信
        if (scene === 'admin_reset_password') {
            await this.assertAdminAccountExists(phone);
        }
        if (await this.redisService.exists(redis_keys_1.RedisKey.smsLimitPhone(phone))) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.RATE_LIMIT);
        }
        const ipKey = redis_keys_1.RedisKey.smsLimitIp(ip || 'unknown');
        const ipCount = Number((await this.redisService.get(ipKey)) || '0');
        const ipLimit = Number(process.env.SMS_LIMIT_PER_IP_HOUR || '20');
        if (ipCount >= ipLimit) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.RATE_LIMIT);
        }
        const len = Number(process.env.SMS_CODE_LENGTH || '6');
        const ttl = Number(process.env.SMS_CODE_TTL || '300');
        const code = (0, crypto_1.randomDigits)(len);
        await this.adapter.sendVerificationCode(phone, code, scene);
        await this.redisService.setex(redis_keys_1.RedisKey.smsCode(phone), ttl, code);
        await this.redisService.setex(redis_keys_1.RedisKey.smsLimitPhone(phone), 60, '1');
        if (ipCount === 0) {
            await this.redisService.setex(ipKey, 3600, '1');
        }
        else {
            await this.redisService.incr(ipKey);
        }
        const mode = process.env.SMS_MODE || 'test';
        return mode === 'test' ? { debugCode: code } : {};
    }
    async verifyAndConsume(phone, code) {
        if (!(0, crypto_1.isMobilePhone)(phone) || !code) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.LOGIN_FAILED);
        }
        const key = redis_keys_1.RedisKey.smsCode(phone);
        const saved = await this.redisService.get(key);
        if (!saved || saved !== code) {
            const failKey = redis_keys_1.RedisKey.smsFail(phone);
            const fails = await this.redisService.incr(failKey);
            if (fails === 1)
                await this.redisService.expire(failKey, 900);
            if (fails >= 5) {
                await this.redisService.del(key);
            }
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.LOGIN_FAILED);
        }
        await this.redisService.del(key, redis_keys_1.RedisKey.smsFail(phone));
    }
};
exports.SmsService = SmsService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", redis_service_1.RedisService)
], SmsService.prototype, "redisService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", captcha_service_1.CaptchaService)
], SmsService.prototype, "captchaService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], SmsService.prototype, "mysqlService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", sms_test_adapter_1.SmsTestAdapter)
], SmsService.prototype, "smsTestAdapter", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", sms_aliyun_adapter_1.SmsAliyunAdapter)
], SmsService.prototype, "smsAliyunAdapter", void 0);
__decorate([
    (0, core_1.Init)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SmsService.prototype, "init", null);
exports.SmsService = SmsService = __decorate([
    (0, core_1.Provide)()
], SmsService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic21zLnNlcnZpY2UuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvc2VydmljZS9zbXMuc2VydmljZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBdUQ7QUFHdkQsc0VBQWlFO0FBQ2pFLDBFQUFxRTtBQUNyRSxtREFBK0M7QUFDL0MsdURBQW1EO0FBQ25ELG1EQUErQztBQUMvQyxxREFBZ0Q7QUFDaEQsbURBQStDO0FBQy9DLHVEQUFrRDtBQUNsRCw2Q0FBMEU7QUFHbkUsSUFBTSxVQUFVLEdBQWhCLE1BQU0sVUFBVTtJQUVyQixZQUFZLENBQWU7SUFHM0IsY0FBYyxDQUFpQjtJQUcvQixZQUFZLENBQWU7SUFHM0IsY0FBYyxDQUFpQjtJQUcvQixnQkFBZ0IsQ0FBbUI7SUFFM0IsT0FBTyxDQUFVO0lBR25CLEFBQU4sS0FBSyxDQUFDLElBQUk7UUFDUixNQUFNLElBQUksR0FBRyxPQUFPLENBQUMsR0FBRyxDQUFDLFFBQVEsSUFBSSxNQUFNLENBQUM7UUFDNUMsSUFBSSxDQUFDLE9BQU8sR0FBRyxJQUFJLEtBQUssTUFBTSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsZ0JBQWdCLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQyxjQUFjLENBQUM7SUFDL0UsQ0FBQztJQUVELHNDQUFzQztJQUM5QixLQUFLLENBQUMsd0JBQXdCLENBQUMsS0FBYTtRQUNsRCxNQUFNLFNBQVMsR0FBRyxJQUFBLGtCQUFTLEVBQUMsS0FBSyxDQUFDLENBQUM7UUFDbkMsTUFBTSxJQUFJLEdBQUcsTUFBTSxJQUFJLENBQUMsWUFBWSxDQUFDLEtBQUssQ0FDeEMsZ0VBQWdFLEVBQ2hFLENBQUMsU0FBUyxDQUFDLENBQ1osQ0FBQztRQUNGLElBQUksQ0FBQyxJQUFJLENBQUMsTUFBTSxFQUFFLENBQUM7WUFDakIsTUFBTSxJQUFJLG9CQUFRLENBQUMsdUJBQVMsQ0FBQyxVQUFVLEVBQUUsYUFBYSxDQUFDLENBQUM7UUFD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