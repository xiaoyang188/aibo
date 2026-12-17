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
exports.LeadController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const auth_middleware_1 = require("../middleware/auth.middleware");
const lead_service_1 = require("../service/lead.service");
const field_limits_1 = require("../common/field-limits");
class LeadCreateDTO {
    source;
    contactName;
    phone;
    city;
    monthlyVolume;
    industryNeed;
    devices;
    salesName;
    followNote;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string()
        .valid('mp_list', 'mp_device', 'mp_rent', 'web_coop', 'admin')
        .optional()),
    __metadata("design:type", String)
], LeadCreateDTO.prototype, "source", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(field_limits_1.FieldLimit.name)),
    __metadata("design:type", String)
], LeadCreateDTO.prototype, "contactName", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(field_limits_1.FieldLimit.phone).pattern(field_limits_1.MOBILE_PHONE_PATTERN)),
    __metadata("design:type", String)
], LeadCreateDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(64)),
    __metadata("design:type", String)
], LeadCreateDTO.prototype, "city", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(64)),
    __metadata("design:type", String)
], LeadCreateDTO.prototype, "monthlyVolume", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.industryNeed)),
    __metadata("design:type", String)
], LeadCreateDTO.prototype, "industryNeed", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.object()).optional()),
    __metadata("design:type", Array)
], LeadCreateDTO.prototype, "devices", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(64)),
    __metadata("design:type", String)
], LeadCreateDTO.prototype, "salesName", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().allow('', null).optional().max(field_limits_1.FieldLimit.note)),
    __metadata("design:type", String)
], LeadCreateDTO.prototype, "followNote", void 0);
class LeadFollowDTO {
    salesName;
    followStatus;
    followNote;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().allow('', null).optional().max(64)),
    __metadata("design:type", String)
], LeadFollowDTO.prototype, "salesName", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string()
        .valid('pending', 'following', 'invalid')
        .optional()),
    __metadata("design:type", String)
], LeadFollowDTO.prototype, "followStatus", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().allow('', null).optional().max(field_limits_1.FieldLimit.note)),
    __metadata("design:type", String)
], LeadFollowDTO.prototype, "followNote", void 0);
class LeadSignContractDTO {
    salesName;
    contractUrl;
    contractKey;
    contractNo;
    signedAt;
    monthlyRent;
    leaseMonths;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().max(64)),
    __metadata("design:type", String)
], LeadSignContractDTO.prototype, "salesName", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(512)),
    __metadata("design:type", String)
], LeadSignContractDTO.prototype, "contractUrl", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(255)),
    __metadata("design:type", String)
], LeadSignContractDTO.prototype, "contractKey", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(64)),
    __metadata("design:type", String)
], LeadSignContractDTO.prototype, "contractNo", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null)),
    __metadata("design:type", String)
], LeadSignContractDTO.prototype, "signedAt", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().required().min(0)),
    __metadata("design:type", Number)
], LeadSignContractDTO.prototype, "monthlyRent", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().required().min(1)),
    __metadata("design:type", Number)
], LeadSignContractDTO.prototype, "leaseMonths", void 0);
let LeadController = class LeadController {
    ctx;
    leadService;
    async list(source, followStatus, keyword, page, pageSize) {
        const data = await this.leadService.list({
            source,
            followStatus,
            keyword,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        });
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    async exportCsv(source, followStatus, keyword, fields, mask) {
        const csv = await this.leadService.exportCsv({
            source,
            followStatus,
            keyword,
            fields: String(fields || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            mask: mask !== '0',
        });
        const stamp = new Date().toISOString().slice(0, 10);
        this.ctx.set('Content-Type', 'text/csv; charset=utf-8');
        this.ctx.set('Content-Disposition', `attachment; filename="leads-${stamp}.csv"`);
        this.ctx.body = Buffer.from(csv, 'utf8');
    }
    async detail(id) {
        const item = await this.leadService.getById(id);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async create(_body) {
        throw new biz_error_1.BizError(error_codes_1.ErrorCode.FORBIDDEN, '后台不允许手工录入线索');
    }
    async follow(id, body) {
        const item = await this.leadService.follow(id, body);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async signContract(id, body) {
        const item = await this.leadService.signContract(id, body);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
};
exports.LeadController = LeadController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], LeadController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", lead_service_1.LeadService)
], LeadController.prototype, "leadService", void 0);
__decorate([
    (0, core_1.Get)('/'),
    __param(0, (0, core_1.Query)('source')),
    __param(1, (0, core_1.Query)('followStatus')),
    __param(2, (0, core_1.Query)('keyword')),
    __param(3, (0, core_1.Query)('page')),
    __param(4, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], LeadController.prototype, "list", null);
__decorate([
    (0, core_1.Get)('/export'),
    __param(0, (0, core_1.Query)('source')),
    __param(1, (0, core_1.Query)('followStatus')),
    __param(2, (0, core_1.Query)('keyword')),
    __param(3, (0, core_1.Query)('fields')),
    __param(4, (0, core_1.Query)('mask')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], LeadController.prototype, "exportCsv", null);
__decorate([
    (0, core_1.Get)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LeadController.prototype, "detail", null);
__decorate([
    (0, core_1.Post)('/'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [LeadCreateDTO]),
    __metadata("design:returntype", Promise)
], LeadController.prototype, "create", null);
__decorate([
    (0, core_1.Put)('/:id/follow'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, LeadFollowDTO]),
    __metadata("design:returntype", Promise)
], LeadController.prototype, "follow", null);
__decorate([
    (0, core_1.Put)('/:id/sign-contract'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, LeadSignContractDTO]),
    __metadata("design:returntype", Promise)
], LeadController.prototype, "signContract", null);
exports.LeadController = LeadController = __decorate([
    (0, core_1.Controller)('/v1/admin/leads', { middleware: [auth_middleware_1.AuthMiddleware] })
], LeadController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibGVhZC5jb250cm9sbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbnRyb2xsZXIvbGVhZC5jb250cm9sbGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQVN3QjtBQUV4QixpREFBb0Q7QUFDcEQseURBQTRDO0FBQzVDLG1EQUErQztBQUMvQyx1REFBa0Q7QUFDbEQsbUVBQStEO0FBQy9ELDBEQUlpQztBQUVqQyx5REFBMEU7QUFFMUUsTUFBTSxhQUFhO0lBTWpCLE1BQU0sQ0FBYztJQUdwQixXQUFXLENBQVM7SUFHcEIsS0FBSyxDQUFTO0lBR2QsSUFBSSxDQUFpQjtJQUdyQixhQUFhLENBQWlCO0lBRzlCLFlBQVksQ0FBaUI7SUFHN0IsT0FBTyxDQUErRDtJQUd0RSxTQUFTLENBQWlCO0lBRzFCLFVBQVUsQ0FBaUI7Q0FDNUI7QUF6QkM7SUFMQyxJQUFBLGVBQUksRUFDSCxtQkFBUSxDQUFDLE1BQU0sRUFBRTtTQUNkLEtBQUssQ0FBQyxTQUFTLEVBQUUsV0FBVyxFQUFFLFNBQVMsRUFBRSxVQUFVLEVBQUUsT0FBTyxDQUFDO1NBQzdELFFBQVEsRUFBRSxDQUNkOzs2Q0FDbUI7QUFHcEI7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyx5QkFBVSxDQUFDLElBQUksQ0FBQyxDQUFDOztrREFDcEM7QUFHcEI7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyx5QkFBVSxDQUFDLEtBQUssQ0FBQyxDQUFDLE9BQU8sQ0FBQyxtQ0FBb0IsQ0FBQyxDQUFDOzs0Q0FDekU7QUFHZDtJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsS0FBSyxDQUFDLEVBQUUsRUFBRSxJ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