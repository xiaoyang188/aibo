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
exports.MpFeedbackController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
const redis_keys_1 = require("../common/redis-keys");
const auth_middleware_1 = require("../middleware/auth.middleware");
const jwt_service_1 = require("../service/jwt.service");
const mysql_service_1 = require("../service/mysql.service");
const redis_service_1 = require("../service/redis.service");
class MpFeedbackDTO {
    content;
    contact;
    /** 原型类型：不入库，拼进 content 前缀 */
    type;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().min(5).max(500)),
    __metadata("design:type", String)
], MpFeedbackDTO.prototype, "content", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(64)),
    __metadata("design:type", String)
], MpFeedbackDTO.prototype, "contact", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string()
        .valid('feature', 'experience', 'other')
        .optional()
        .allow('', null)),
    __metadata("design:type", String)
], MpFeedbackDTO.prototype, "type", void 0);
const TYPE_LABEL = {
    feature: '功能建议',
    experience: '体验问题',
    other: '其他',
};
/** 小程序公开意见反馈 */
let MpFeedbackController = class MpFeedbackController {
    ctx;
    mysqlService;
    redisService;
    jwtService;
    async create(body) {
        let content = String(body.content || '').trim();
        if (content.length < 5) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写至少 5 个字的反馈内容');
        }
        const type = String(body.type || '').trim();
        if (type && TYPE_LABEL[type]) {
            content = `[${TYPE_LABEL[type]}] ${content}`;
        }
        const contact = String(body.contact || '').trim() || null;
        if (contact && /^\d{11}$/.test(contact) && !(0, crypto_1.isMobilePhone)(contact)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写正确手机号');
        }
        const ip = this.ctx.ip ||
            String(this.ctx.get('x-forwarded-for') || '')
                .split(',')[0]
                .trim() ||
            'unknown';
        await this.assertIpRateLimit(ip);
        const id = (0, crypto_1.newId)('fb');
        const userId = this.tryMpUserId();
        await this.mysqlService.execute(`INSERT INTO user_feedback (id, source, user_id, content, contact, status)
       VALUES (?, 'mp', ?, ?, ?, 'pending')`, [id, userId, content, contact]);
        return (0, api_response_1.ok)({ id }, this.ctx.requestId);
    }
    async myList(page, pageSize) {
        const userId = this.ctx.user?.userId;
        if (!userId) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.UNAUTHORIZED);
        }
        const current = Math.max(1, Number(page || 1));
        const size = Math.min(50, Math.max(1, Number(pageSize || 20)));
        const countRows = await this.mysqlService.query(`SELECT COUNT(1) AS total FROM user_feedback WHERE source = 'mp' AND user_id = ?`, [userId]);
        const total = Number(countRows[0]?.total || 0);
        const rows = await this.mysqlService.query(`SELECT id, content, contact, status, reply_note, created_at, updated_at
       FROM user_feedback
       WHERE source = 'mp' AND user_id = ?
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`, [userId, size, (current - 1) * size]);
        return (0, api_response_1.ok)({
            list: rows.map((r) => this.toPublic(r)),
            total,
            page: current,
            pageSize: size,
        }, this.ctx.requestId);
    }
    toPublic(r) {
        const raw = String(r.content || '');
        const m = raw.match(/^\[(功能建议|体验问题|其他)\]\s*/);
        const status = r.status === 'done' ? 'done' : 'pending';
        return {
            id: r.id,
            typeLabel: m ? m[1] : '意见反馈',
            content: m ? raw.slice(m[0].length) : raw,
            status,
            statusLabel: status === 'done' ? '已处理' : '处理中',
            replyNote: r.reply_note || '',
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    tryMpUserId() {
        try {
            const header = this.ctx.get('authorization') || '';
            const m = header.match(/^Bearer\s+(.+)$/i);
            if (!m)
                return null;
            const payload = this.jwtService.verifyAccess(m[1].trim());
            if (payload.type === 'mp' && payload.sub)
                return payload.sub;
        }
        catch {
            /* 未登录或 token 无效时仍允许匿名提交 */
        }
        return null;
    }
    async assertIpRateLimit(ip) {
        const limitKey = redis_keys_1.RedisKey.mpFeedbackIp(ip);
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
exports.MpFeedbackController = MpFeedbackController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], MpFeedbackController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], MpFeedbackController.prototype, "mysqlService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", redis_service_1.RedisService)
], MpFeedbackController.prototype, "redisService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", jwt_service_1.JwtService)
], MpFeedbackController.prototype, "jwtService", void 0);
__decorate([
    (0, core_1.Post)('/feedback'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [MpFeedbackDTO]),
    __metadata("design:returntype", Promise)
], MpFeedbackController.prototype, "create", null);
__decorate([
    (0, core_1.Get)('/feedback', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Query)('page')),
    __param(1, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], MpFeedbackController.prototype, "myList", null);
exports.MpFeedbackController = MpFeedbackController = __decorate([
    (0, core_1.Controller)('/v1/mp')
], MpFeedbackController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibXAtZmVlZGJhY2suY29udHJvbGxlci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3NyYy9jb250cm9sbGVyL21wLWZlZWRiYWNrLmNvbnRyb2xsZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7O0FBQUEseUNBQTRFO0FBRTVFLGlEQUFvRDtBQUVwRCx5REFBNEM7QUFDNUMsbURBQStDO0FBQy9DLHVEQUFrRDtBQUNsRCw2Q0FBd0Q7QUFDeEQscURBQWdEO0FBQ2hELG1FQUErRDtBQUMvRCx3REFBb0Q7QUFDcEQsNERBQXdEO0FBQ3hELDREQUF3RDtBQUV4RCxNQUFNLGFBQWE7SUFFakIsT0FBTyxDQUFTO0lBR2hCLE9BQU8sQ0FBVTtJQUVqQiw2QkFBNkI7SUFPN0IsSUFBSSxDQUFVO0NBQ2Y7QUFiQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsR0FBRyxDQUFDLENBQUMsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsQ0FBQzs7OENBQ25DO0FBR2hCO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxLQUFLLENBQUMsRUFBRSxFQUFFLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQzs7OENBQzFDO0FBU2pCO0lBTkMsSUFBQSxlQUFJLEVBQ0gsbUJBQVEsQ0FBQyxNQUFNLEVBQUU7U0FDZCxLQUFLLENBQUMsU0FBUyxFQUFFLFlBQVksRUFBRSxPQUFPLENBQUM7U0FDdkMsUUFBUSxFQUFFO1NBQ1YsS0FBSyxDQUFDLEVBQUUsRUFBRSxJQUFJLENBQUMsQ0FDbkI7OzJDQUNhO0FBR2hCLE1BQU0sVUFBVSxHQUEyQjtJQUN6QyxPQUFPLEVBQUUsTUFBTTtJQUNmLFVBQVUsRUFBRSxNQUFNO0lBQ2xCLEtBQUssRUFBRSxJQUFJO0NBQ1osQ0FBQztBQUVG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