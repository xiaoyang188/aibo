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
exports.AdminAuthService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const sms_service_1 = require("./sms.service");
const jwt_service_1 = require("./jwt.service");
const redis_service_1 = require("./redis.service");
const redis_keys_1 = require("../common/redis-keys");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
let AdminAuthService = class AdminAuthService {
    mysqlService;
    smsService;
    jwtService;
    redisService;
    async issueLoginResult(input) {
        const tokens = await this.jwtService.issueTokenPair({
            userId: input.userId,
            type: 'admin',
            role: input.role,
        });
        return {
            tokens,
            user: {
                userId: input.userId,
                role: input.role,
                phoneMask: (0, crypto_1.maskPhone)(input.phone),
            },
        };
    }
    async smsLogin(input) {
        const lockKey = redis_keys_1.RedisKey.loginLockIp(input.ip || 'unknown');
        if (await this.redisService.exists(lockKey)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.RATE_LIMIT);
        }
        try {
            await this.smsService.verifyAndConsume(input.phone, input.code);
        }
        catch (err) {
            const fails = await this.redisService.incr(`login:fail:ip:${input.ip || 'unknown'}`);
            if (fails === 1) {
                await this.redisService.expire(`login:fail:ip:${input.ip || 'unknown'}`, 900);
            }
            if (fails >= 5) {
                await this.redisService.setex(lockKey, 900, '1');
            }
            throw err;
        }
        const phoneHash = (0, crypto_1.hashPhone)(input.phone);
        const rows = await this.mysqlService.query('SELECT id, phone_cipher, password_hash, role, status FROM admin_user WHERE phone_hash = ? LIMIT 1', [phoneHash]);
        let userId;
        let role = 'operator';
        if (!rows.length) {
            // 奠基期：首次短信登录自动建运营账号（后续可改为后台邀请制）
            userId = (0, crypto_1.newId)('adm');
            await this.mysqlService.execute(`INSERT INTO admin_user (id, phone_cipher, phone_hash, role, status)
         VALUES (?, ?, ?, 'operator', 1)`, [userId, (0, crypto_1.encryptPhone)(input.phone), phoneHash]);
        }
        else {
            if (rows[0].status !== 1) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.LOGIN_FAILED);
            }
            userId = rows[0].id;
            role = rows[0].role || 'operator';
        }
        return this.issueLoginResult({ userId, role, phone: input.phone });
    }
    async passwordLogin(input) {
        if (!(0, crypto_1.isMobilePhone)(input.phone) || !input.password) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION);
        }
        const lockKey = redis_keys_1.RedisKey.loginLockIp(input.ip || 'unknown');
        if (await this.redisService.exists(lockKey)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.RATE_LIMIT);
        }
        const phoneHash = (0, crypto_1.hashPhone)(input.phone);
        const rows = await this.mysqlService.query('SELECT id, phone_cipher, password_hash, role, status FROM admin_user WHERE phone_hash = ? LIMIT 1', [phoneHash]);
        const fail = async () => {
            const fails = await this.redisService.incr(`login:fail:ip:${input.ip || 'unknown'}`);
            if (fails === 1) {
                await this.redisService.expire(`login:fail:ip:${input.ip || 'unknown'}`, 900);
            }
            if (fails >= 5) {
                await this.redisService.setex(lockKey, 900, '1');
            }
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.LOGIN_FAILED);
        };
        if (!rows.length || rows[0].status !== 1 || !rows[0].password_hash) {
            await fail();
        }
        const admin = rows[0];
        if (!(0, crypto_1.verifyPassword)(input.password, admin.password_hash)) {
            await fail();
        }
        return this.issueLoginResult({
            userId: admin.id,
            role: admin.role || 'operator',
            phone: input.phone,
        });
    }
    /** 创建或更新后台账号密码（运维种子用） */
    async upsertAdminWithPassword(input) {
        if (!(0, crypto_1.isMobilePhone)(input.phone) || !input.password) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION);
        }
        const phoneHash = (0, crypto_1.hashPhone)(input.phone);
        const passwordHash = (0, crypto_1.hashPassword)(input.password);
        const role = input.role || 'admin';
        const rows = await this.mysqlService.query('SELECT id FROM admin_user WHERE phone_hash = ? LIMIT 1', [phoneHash]);
        if (rows.length) {
            await this.mysqlService.execute(`UPDATE admin_user
         SET password_hash = ?, role = ?, status = 1, phone_cipher = ?, updated_at = NOW()
         WHERE id = ?`, [passwordHash, role, (0, crypto_1.encryptPhone)(input.phone), rows[0].id]);
            return { userId: rows[0].id, created: false };
        }
        const userId = (0, crypto_1.newId)('adm');
        await this.mysqlService.execute(`INSERT INTO admin_user (id, phone_cipher, phone_hash, password_hash, role, status)
       VALUES (?, ?, ?, ?, ?, 1)`, [userId, (0, crypto_1.encryptPhone)(input.phone), phoneHash, passwordHash, role]);
        return { userId, created: true };
    }
    /**
     * 忘记密码：手机号 + 短信验证码重置密码。
     * 仅允许已存在且启用的后台账号；不自动开户。
     */
    async resetPasswordBySms(input) {
        if (!(0, crypto_1.isMobilePhone)(input.phone)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '手机号格式错误');
        }
        const password = String(input.password || '');
        if (password.length < 6 || password.length > 64) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '密码长度需为 6–64 位');
        }
        const lockKey = redis_keys_1.RedisKey.loginLockIp(input.ip || 'unknown');
        if (await this.redisService.exists(lockKey)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.RATE_LIMIT);
        }
        try {
            await this.smsService.verifyAndConsume(input.phone, input.code);
        }
        catch (err) {
            const fails = await this.redisService.incr(`login:fail:ip:${input.ip || 'unknown'}`);
            if (fails === 1) {
                await this.redisService.expire(`login:fail:ip:${input.ip || 'unknown'}`, 900);
            }
            if (fails >= 5) {
                await this.redisService.setex(lockKey, 900, '1');
            }
            throw err;
        }
        const phoneHash = (0, crypto_1.hashPhone)(input.phone);
        const rows = await this.mysqlService.query('SELECT id, status FROM admin_user WHERE phone_hash = ? LIMIT 1', [phoneHash]);
        if (!rows.length) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '该手机号未注册后台账号');
        }
        if (rows[0].status !== 1) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.LOGIN_FAILED, '账号已停用，无法重置密码');
        }
        const passwordHash = (0, crypto_1.hashPassword)(password);
        await this.mysqlService.execute(`UPDATE admin_user SET password_hash = ?, updated_at = NOW() WHERE id = ?`, [passwordHash, rows[0].id]);
        return { ok: true };
    }
    async me(userId) {
        const rows = await this.mysqlService.query('SELECT id, phone_cipher, role, status FROM admin_user WHERE id = ? LIMIT 1', [userId]);
        if (!rows.length || rows[0].status !== 1) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.UNAUTHORIZED);
        }
        let phoneMask = '***';
        try {
            const { decryptPhone, maskPhone: mask } = await Promise.resolve().then(() => __importStar(require('../common/crypto')));
            phoneMask = mask(decryptPhone(rows[0].phone_cipher));
        }
        catch {
            phoneMask = '***';
        }
        return {
            userId: rows[0].id,
            role: rows[0].role,
            phoneMask,
        };
    }
    async logout(refreshToken) {
        if (refreshToken) {
            await this.jwtService.revokeRefresh(refreshToken);
        }
        return {};
    }
};
exports.AdminAuthService = AdminAuthService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], AdminAuthService.prototype, "mysqlService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", sms_service_1.SmsService)
], AdminAuthService.prototype, "smsService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", jwt_service_1.JwtService)
], AdminAuthService.prototype, "jwtService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", redis_service_1.RedisService)
], AdminAuthService.prototype, "redisService", void 0);
exports.AdminAuthService = AdminAuthService = __decorate([
    (0, core_1.Provide)()
], AdminAuthService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYWRtaW4tYXV0aC5zZXJ2aWNlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3NlcnZpY2UvYWRtaW4tYXV0aC5zZXJ2aWNlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQUFpRDtBQUVqRCxtREFBK0M7QUFDL0MsK0NBQTJDO0FBQzNDLCtDQUFzRDtBQUN0RCxtREFBK0M7QUFDL0MscURBQWdEO0FBQ2hELG1EQUErQztBQUMvQyx1REFBa0Q7QUFDbEQsNkNBUTBCO0FBV25CLElBQU0sZ0JBQWdCLEdBQXRCLE1BQU0sZ0JBQWdCO0lBRTNCLFlBQVksQ0FBZTtJQUczQixVQUFVLENBQWE7SUFHdkIsVUFBVSxDQUFhO0lBR3ZCLFlBQVksQ0FBZTtJQUVuQixLQUFLLENBQUMsZ0JBQWdCLENBQUMsS0FJOUI7UUFDQyxNQUFNLE1BQU0sR0FBRyxNQUFNLElBQUksQ0FBQyxVQUFVLENBQUMsY0FBYyxDQUFDO1lBQ2xELE1BQU0sRUFBRSxLQUFLLENBQUMsTUFBTTtZQUNwQixJQUFJLEVBQUUsT0FBTztZQUNiLElBQUksRUFBRSxLQUFLLENBQUMsSUFBSTtTQUNqQixDQUFDLENBQUM7UUFDSCxPQUFPO1lBQ0wsTUFBTTtZQUNOLElBQUksRUFBRTtnQkFDSixNQUFNLEVBQUUsS0FBSyxDQUFDLE1BQU07Z0JBQ3BCLElBQUksRUFBRSxLQUFLLENBQUMsSUFBSTtnQkFDaEIsU0FBUyxFQUFFLElBQUEsa0JBQVMsRUFBQyxLQUFLLENBQUMsS0FBSyxDQUFDO2FBQ2xDO1NBQ0YsQ0FBQztJQUNKLENBQUM7SUFFRCxLQUFLLENBQUMsUUFBUSxDQUFDLEtBSWQ7UUFDQyxNQUFNLE9BQU8sR0FBRyxxQkFBUSxDQUFDLFdBQVcsQ0FBQyxLQUFLLENBQUMsRUFBRSxJQUFJLFNBQVMsQ0FBQyxDQUFDO1FBQzVELElBQUksTUFBTSxJQUFJLENBQUMsWUFBWSxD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