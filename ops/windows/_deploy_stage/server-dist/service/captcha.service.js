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
exports.CaptchaService = void 0;
const core_1 = require("@midwayjs/core");
const crypto_1 = require("crypto");
const redis_service_1 = require("./redis.service");
const redis_keys_1 = require("../common/redis-keys");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
let CaptchaService = class CaptchaService {
    redisService;
    async assertValid(captchaToken) {
        if (!captchaToken) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.CAPTCHA_INVALID);
        }
        const mode = process.env.CAPTCHA_MODE || 'test';
        if (mode === 'test') {
            const allow = process.env.CAPTCHA_TEST_TOKEN || 'test-captcha-ok';
            if (captchaToken !== allow) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.CAPTCHA_INVALID);
            }
            return;
        }
        // prod：校验 Redis 中一次性 token
        const key = redis_keys_1.RedisKey.captcha(captchaToken);
        const ok = await this.redisService.exists(key);
        if (!ok)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.CAPTCHA_INVALID);
        await this.redisService.del(key);
    }
    /** 生成加减算式挑战，答案存 Redis（短 TTL） */
    async createChallenge() {
        const a = 1 + Math.floor(Math.random() * 9);
        const b = 1 + Math.floor(Math.random() * 9);
        const op = Math.random() > 0.5 ? '+' : '-';
        const left = op === '-' ? Math.max(a, b) : a;
        const right = op === '-' ? Math.min(a, b) : b;
        const answer = op === '+' ? left + right : left - right;
        const challengeId = (0, crypto_1.randomBytes)(16).toString('hex');
        await this.redisService.setex(redis_keys_1.RedisKey.captchaChallenge(challengeId), 300, String(answer));
        return {
            challengeId,
            question: `${left} ${op} ${right} = ?`,
            expiresIn: 300,
        };
    }
    /** 校验算式答案并签发一次性 captchaToken */
    async verifyChallenge(challengeId, answer) {
        const id = String(challengeId || '').trim();
        const ans = String(answer || '').trim();
        if (!id || !ans) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.CAPTCHA_INVALID, '请完成验证码');
        }
        const key = redis_keys_1.RedisKey.captchaChallenge(id);
        const expected = await this.redisService.get(key);
        if (expected == null) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.CAPTCHA_INVALID, '验证码已过期，请换一题');
        }
        await this.redisService.del(key);
        if (String(expected) !== ans) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.CAPTCHA_INVALID, '验证码答案错误');
        }
        const mode = process.env.CAPTCHA_MODE || 'test';
        if (mode === 'test') {
            return {
                captchaToken: process.env.CAPTCHA_TEST_TOKEN || 'test-captcha-ok',
            };
        }
        const captchaToken = (0, crypto_1.randomBytes)(24).toString('hex');
        await this.redisService.setex(redis_keys_1.RedisKey.captcha(captchaToken), 600, '1');
        return { captchaToken };
    }
};
exports.CaptchaService = CaptchaService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", redis_service_1.RedisService)
], CaptchaService.prototype, "redisService", void 0);
exports.CaptchaService = CaptchaService = __decorate([
    (0, core_1.Provide)()
], CaptchaService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY2FwdGNoYS5zZXJ2aWNlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3NlcnZpY2UvY2FwdGNoYS5zZXJ2aWNlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7OztBQUFBLHlDQUFpRDtBQUNqRCxtQ0FBcUM7QUFDckMsbURBQStDO0FBQy9DLHFEQUFnRDtBQUNoRCxtREFBK0M7QUFDL0MsdURBQWtEO0FBRzNDLElBQU0sY0FBYyxHQUFwQixNQUFNLGNBQWM7SUFFekIsWUFBWSxDQUFlO0lBRTNCLEtBQUssQ0FBQyxXQUFXLENBQUMsWUFBb0I7UUFDcEMsSUFBSSxDQUFDLFlBQVksRUFBRSxDQUFDO1lBQ2xCLE1BQU0sSUFBSSxvQkFBUSxDQUFDLHVCQUFTLENBQUMsZUFBZSxDQUFDLENBQUM7UUFDaEQsQ0FBQztRQUNELE1BQU0sSUFBSSxHQUFHLE9BQU8sQ0FBQyxHQUFHLENBQUMsWUFBWSxJQUFJLE1BQU0sQ0FBQztRQUNoRCxJQUFJLElBQUksS0FBSyxNQUFNLEVBQUUsQ0FBQztZQUNwQixNQUFNLEtBQUssR0FBRyxPQUFPLENBQUMsR0FBRyxDQUFDLGtCQUFrQixJQUFJLGlCQUFpQixDQUFDO1lBQ2xFLElBQUksWUFBWSxLQUFLLEtBQUssRUFBRSxDQUFDO2dCQUMzQixNQUFNLElBQUksb0JBQVEsQ0FBQyx1QkFBUyxDQUFDLGVBQWUsQ0FBQyxDQUFDO1lBQ2hELENBQUM7WUFDRCxPQUFPO1FBQ1QsQ0FBQztRQUNELDJCQUEyQjtRQUMzQixNQUFNLEdBQUcsR0FBRyxxQkFBUSxDQUFDLE9BQU8sQ0FBQyxZQUFZLENBQUMsQ0FBQztRQUMzQyxNQUFNLEVBQUUsR0FBRyxNQUFNLElBQUksQ0FBQyxZQUFZLENBQUMsTUFBTSxDQUFDLEdBQUcsQ0FBQyxDQUFDO1FBQy9DLElBQUksQ0FBQyxFQUFFO1lBQUUsTUFBTSxJQUFJLG9CQUFRLENBQUMsdUJBQVMsQ0FBQyxlQUFlLENBQUMsQ0FBQztRQUN2RCxNQUFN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