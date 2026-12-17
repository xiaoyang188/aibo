"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JwtService = void 0;
const core_1 = require("@midwayjs/core");
const jwt = __importStar(require("jsonwebtoken"));
const crypto_1 = require("crypto");
const redis_service_1 = require("./redis.service");
const redis_keys_1 = require("../common/redis-keys");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
let JwtService = class JwtService {
    redisService;
    secret() {
        const s = process.env.JWT_SECRET || '';
        if (s.length < 32) {
            // 本地可跑；生产必须配置足够长密钥
            return (s + '0123456789abcdef0123456789abcdef').slice(0, 32);
        }
        return s;
    }
    accessDays(type) {
        const raw = type === 'mp'
            ? process.env.JWT_MP_ACCESS_DAYS
            : process.env.JWT_ADMIN_ACCESS_DAYS;
        const n = Number(raw ?? '0');
        return Number.isFinite(n) ? n : 0;
    }
    refreshDays() {
        const n = Number(process.env.JWT_REFRESH_DAYS ?? '7');
        return Number.isFinite(n) && n > 0 ? n : 7;
    }
    signAccess(payload) {
        const days = this.accessDays(payload.type);
        const body = { ...payload };
        const options = { algorithm: 'HS256' };
        let expiresIn = null;
        if (days > 0) {
            expiresIn = days * 86400;
            options.expiresIn = expiresIn;
        }
        const token = jwt.sign(body, this.secret(), options);
        return { token, expiresIn };
    }
    async issueTokenPair(input) {
        const { token: accessToken, expiresIn } = this.signAccess({
            sub: input.userId,
            type: input.type,
            role: input.role,
        });
        const refreshToken = (0, crypto_1.randomBytes)(32).toString('hex');
        const ttl = this.refreshDays() * 86400;
        await this.redisService.setex(redis_keys_1.RedisKey.refresh(refreshToken), ttl, JSON.stringify({
            userId: input.userId,
            type: input.type,
            role: input.role || '',
        }));
        return {
            accessToken,
            refreshToken,
            tokenType: 'Bearer',
            expiresIn,
        };
    }
    verifyAccess(token) {
        try {
            const payload = jwt.verify(token, this.secret(), {
                algorithms: ['HS256'],
            });
            if (!payload?.sub || (payload.type !== 'mp' && payload.type !== 'admin')) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.UNAUTHORIZED);
            }
            return payload;
        }
        catch (err) {
            if (err instanceof biz_error_1.BizError)
                throw err;
            if (err instanceof jwt.TokenExpiredError) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.TOKEN_EXPIRED);
            }
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.UNAUTHORIZED);
        }
    }
    async refresh(refreshToken) {
        const key = redis_keys_1.RedisKey.refresh(refreshToken);
        const raw = await this.redisService.get(key);
        if (!raw)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.UNAUTHORIZED);
        const data = JSON.parse(raw);
        await this.redisService.del(key);
        return this.issueTokenPair({
            userId: data.userId,
            type: data.type,
            role: data.role || undefined,
        });
    }
    async revokeRefresh(refreshToken) {
        if (refreshToken)
            await this.redisService.del(redis_keys_1.RedisKey.refresh(refreshToken));
    }
};
exports.JwtService = JwtService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", redis_service_1.RedisService)
], JwtService.prototype, "redisService", void 0);
exports.JwtService = JwtService = __decorate([
    (0, core_1.Provide)(),
    (0, core_1.Scope)(core_1.ScopeEnum.Singleton)
], JwtService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiand0LnNlcnZpY2UuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvc2VydmljZS9qd3Quc2VydmljZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBbUU7QUFDbkUsa0RBQW9DO0FBQ3BDLG1DQUFxQztBQUNyQyxtREFBK0M7QUFDL0MscURBQWdEO0FBQ2hELG1EQUErQztBQUMvQyx1REFBa0Q7QUFxQjNDLElBQU0sVUFBVSxHQUFoQixNQUFNLFVBQVU7SUFFckIsWUFBWSxDQUFlO0lBRW5CLE1BQU07UUFDWixNQUFNLENBQUMsR0FBRyxPQUFPLENBQUMsR0FBRyxDQUFDLFVBQVUsSUFBSSxFQUFFLENBQUM7UUFDdkMsSUFBSSxDQUFDLENBQUMsTUFBTSxHQUFHLEVBQUUsRUFBRSxDQUFDO1lBQ2xCLG1CQUFtQjtZQUNuQixPQUFPLENBQUMsQ0FBQyxHQUFHLGtDQUFrQyxDQUFDLENBQUMsS0FBSyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsQ0FBQztRQUMvRCxDQUFDO1FBQ0QsT0FBTyxDQUFDLENBQUM7SUFDWCxDQUFDO0lBRU8sVUFBVSxDQUFDLElBQWU7UUFDaEMsTUFBTSxHQUFHLEdBQ1AsSUFBSSxLQUFLLElBQUk7WUFDWCxDQUFDLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxrQkFBa0I7WUFDaEMsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMscUJBQXFCLENBQUM7UUFDeEMsTUFBTSxDQUFDLEdBQUcsTUFBTSxDQUFDLEdBQUcsSUFBSSxHQUFHLENBQUMsQ0FBQztRQUM3QixPQUFPLE1BQU0sQ0FBQyxRQUFRLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO0lBQ3BDLENBQUM7SUFFTyxXQUFXO1FBQ2pCLE1BQU0sQ0FBQyxHQUFHLE1BQU0sQ0FBQyxPQUFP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