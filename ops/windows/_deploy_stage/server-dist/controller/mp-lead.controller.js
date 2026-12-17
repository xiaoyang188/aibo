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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MpLeadController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const redis_keys_1 = require("../common/redis-keys");
const auth_middleware_1 = require("../middleware/auth.middleware");
const lead_service_1 = require("../service/lead.service");
const jwt_service_1 = require("../service/jwt.service");
const redis_service_1 = require("../service/redis.service");
class MpLeadCreateDTO {
    scene;
    contactName;
    phone;
    city;
    monthlyVolume;
    companyName;
    devices;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().valid('list', 'device').required()),
    __metadata("design:type", String)
], MpLeadCreateDTO.prototype, "scene", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], MpLeadCreateDTO.prototype, "contactName", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/)),
    __metadata("design:type", String)
], MpLeadCreateDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], MpLeadCreateDTO.prototype, "city", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], MpLeadCreateDTO.prototype, "monthlyVolume", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(128)),
    __metadata("design:type", String)
], MpLeadCreateDTO.prototype, "companyName", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.object()).min(1).required()),
    __metadata("design:type", Array)
], MpLeadCreateDTO.prototype, "devices", void 0);
/** 小程序留资：公开创建 + 登录后按账号查看本人提交 */
let MpLeadController = class MpLeadController {
    ctx;
    leadService;
    jwtService;
    redisService;
    async create(body) {
        const companyName = String(body.companyName || '').trim();
        const monthlyVolume = String(body.monthlyVolume || '').trim();
        const city = String(body.city || '').trim();
        if (!companyName) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写公司名称');
        }
        if (!city) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写企业所在城市');
        }
        if (!monthlyVolume) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请选择月打印量');
        }
        const rawDevices = Array.isArray(body.devices) ? body.devices : [];
        const devices = rawDevices
            .map((d) => ({
            name: String(d?.name || '').trim(),
            qty: Math.max(1, Math.min(999, Number(d?.qty) || 1)),
            monthlyRent: d?.monthlyRent != null && !Number.isNaN(Number(d.monthlyRent))
                ? Number(d.monthlyRent)
                : undefined,
        }))
            .filter((d) => d.name);
        if (!devices.length) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请至少选择一台设备');
        }
        const ip = (this.ctx.ip ||
            String(this.ctx.get('x-forwarded-for') || '')
                .split(',')[0]
                .trim() ||
            'unknown') ||
            'unknown';
        await this.assertIpRateLimit(ip);
        const source = body.scene === 'device' ? 'mp_device' : 'mp_list';
        const mpUserId = this.tryMpUserId();
        const lead = await this.leadService.create({
            source,
            contactName: body.contactName,
            phone: body.phone,
            city,
            monthlyVolume,
            industryNeed: companyName,
            devices,
            mpUserId,
        });
        return (0, api_response_1.ok)({ id: lead.id, code: lead.code }, this.ctx.requestId);
    }
    async myLeads(tab, page, pageSize) {
        const data = await this.leadService.listByMpUser({
            mpUserId: this.ctx.user.userId,
            tab: tab || 'all',
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        });
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    /** 提交时若带登录 token，则绑定到当前账号；未登录则仅落库不留「我的提交」关联 */
    tryMpUserId() {
        const header = this.ctx.get('authorization') || '';
        const m = header.match(/^Bearer\s+(.+)$/i);
        if (!m)
            return null;
        try {
            const payload = this.jwtService.verifyAccess(m[1].trim());
            if (payload.type !== 'mp')
                return null;
            return payload.sub;
        }
        catch {
            return null;
        }
    }
    async assertIpRateLimit(ip) {
        const limitKey = redis_keys_1.RedisKey.mpLeadIp(ip);
        const count = Number((await this.redisService.get(limitKey)) || '0');
        if (count >= 10) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.RATE_LIMIT, '提交过于频繁，请稍后再试');
        }
        if (count === 0) {
            await this.redisService.setex(limitKey, 3600, '1');
        }
        else {
            await this.redisService.incr(limitKey);
        }
    }
};
exports.MpLeadController = MpLeadController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], MpLeadController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", lead_service_1.LeadService)
], MpLeadController.prototype, "leadService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", jwt_service_1.JwtService)
], MpLeadController.prototype, "jwtService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", redis_service_1.RedisService)
], MpLeadController.prototype, "redisService", void 0);
__decorate([
    (0, core_1.Post)('/leads'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [MpLeadCreateDTO]),
    __metadata("design:returntype", Promise)
], MpLeadController.prototype, "create", null);
__decorate([
    (0, core_1.Get)('/leads', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Query)('tab')),
    __param(1, (0, core_1.Query)('page')),
    __param(2, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], MpLeadController.prototype, "myLeads", null);
exports.MpLeadController = MpLeadController = __decorate([
    (0, core_1.Controller)('/v1/mp')
], MpLeadController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibXAtbGVhZC5jb250cm9sbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbnRyb2xsZXIvbXAtbGVhZC5jb250cm9sbGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQUE0RTtBQUU1RSxpREFBb0Q7QUFDcEQseURBQTRDO0FBQzVDLG1EQUErQztBQUMvQyx1REFBa0Q7QUFDbEQscURBQWdEO0FBQ2hELG1FQUErRDtBQUMvRCwwREFBc0Q7QUFDdEQsd0RBQW9EO0FBQ3BELDREQUF3RDtBQUV4RCxNQUFNLGVBQWU7SUFFbkIsS0FBSyxDQUFvQjtJQUd6QixXQUFXLENBQVM7SUFHcEIsS0FBSyxDQUFTO0lBR2QsSUFBSSxDQUFTO0lBR2IsYUFBYSxDQUFTO0lBR3RCLFdBQVcsQ0FBUztJQUdwQixPQUFPLENBS0o7Q0FDSjtBQXhCQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsS0FBSyxDQUFDLE1BQU0sRUFBRSxRQUFRLENBQUMsQ0FBQyxRQUFRLEVBQUUsQ0FBQzs7OENBQ2xDO0FBR3pCO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7O29EQUN2QjtBQUdwQjtJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxlQUFlLENBQUMsQ0FBQzs7OENBQ3REO0FBR2Q7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQzs7NkNBQzlCO0FBR2I7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFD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