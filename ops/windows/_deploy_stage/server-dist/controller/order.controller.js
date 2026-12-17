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
exports.OrderController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const order_service_1 = require("../service/order.service");
const field_limits_1 = require("../common/field-limits");
class OrderStatusDTO {
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().valid('done', 'cancelled').required()),
    __metadata("design:type", String)
], OrderStatusDTO.prototype, "status", void 0);
class OrderSalesDTO {
    salesName;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], OrderSalesDTO.prototype, "salesName", void 0);
class OrderProofDTO {
    proofUrl;
    proofKey;
    installQty;
    installedAt;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(512)),
    __metadata("design:type", String)
], OrderProofDTO.prototype, "proofUrl", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(255)),
    __metadata("design:type", String)
], OrderProofDTO.prototype, "proofKey", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().required().min(1)),
    __metadata("design:type", Number)
], OrderProofDTO.prototype, "installQty", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null)),
    __metadata("design:type", String)
], OrderProofDTO.prototype, "installedAt", void 0);
class OrderCreateDTO {
    customerId;
    customerName;
    contactName;
    phone;
    city;
    deviceSummary;
    salesName;
    signedAt;
    monthlyRent;
    leaseMonths;
    contractNo;
    contractUrl;
    contractKey;
    leadId;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(32)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "customerId", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(128)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "customerName", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(64)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "contactName", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.phone)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(64)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "city", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(255)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "deviceSummary", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "salesName", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "signedAt", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().optional().allow(null).min(0)),
    __metadata("design:type", Number)
], OrderCreateDTO.prototype, "monthlyRent", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().optional().allow(null).min(1)),
    __metadata("design:type", Number)
], OrderCreateDTO.prototype, "leaseMonths", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(64)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "contractNo", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(512)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "contractUrl", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(255)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "contractKey", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(32)),
    __metadata("design:type", String)
], OrderCreateDTO.prototype, "leadId", void 0);
let OrderController = class OrderController {
    ctx;
    orderService;
    async list(status, keyword, page, pageSize) {
        const data = await this.orderService.list({
            status,
            keyword,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        });
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    async create(body) {
        return (0, api_response_1.ok)(await this.orderService.create(body), this.ctx.requestId);
    }
    async detail(id) {
        return (0, api_response_1.ok)(await this.orderService.getById(id), this.ctx.requestId);
    }
    async bindSales(id, body) {
        return (0, api_response_1.ok)(await this.orderService.bindSales(id, body.salesName), this.ctx.requestId);
    }
    async submitProof(id, body) {
        return (0, api_response_1.ok)(await this.orderService.submitProof(id, body), this.ctx.requestId);
    }
    async setStatus(id, body) {
        return (0, api_response_1.ok)(await this.orderService.setStatus(id, body.status), this.ctx.requestId);
    }
};
exports.OrderController = OrderController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], OrderController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", order_service_1.OrderService)
], OrderController.prototype, "orderService", void 0);
__decorate([
    (0, core_1.Get)('/'),
    __param(0, (0, core_1.Query)('status')),
    __param(1, (0, core_1.Query)('keyword')),
    __param(2, (0, core_1.Query)('page')),
    __param(3, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], OrderController.prototype, "list", null);
__decorate([
    (0, core_1.Post)('/'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [OrderCreateDTO]),
    __metadata("design:returntype", Promise)
], OrderController.prototype, "create", null);
__decorate([
    (0, core_1.Get)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], OrderController.prototype, "detail", null);
__decorate([
    (0, core_1.Put)('/:id/sales'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, OrderSalesDTO]),
    __metadata("design:returntype", Promise)
], OrderController.prototype, "bindSales", null);
__decorate([
    (0, core_1.Post)('/:id/proof'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, OrderProofDTO]),
    __metadata("design:returntype", Promise)
], OrderController.prototype, "submitProof", null);
__decorate([
    (0, core_1.Post)('/:id/status'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, OrderStatusDTO]),
    __metadata("design:returntype", Promise)
], OrderController.prototype, "setStatus", null);
exports.OrderController = OrderController = __decorate([
    (0, core_1.Controller)('/v1/admin/orders', { middleware: [auth_middleware_1.AuthMiddleware] })
], OrderController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoib3JkZXIuY29udHJvbGxlci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3NyYy9jb250cm9sbGVyL29yZGVyLmNvbnRyb2xsZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7O0FBQUEseUNBU3dCO0FBRXhCLGlEQUFvRDtBQUNwRCx5REFBNEM7QUFDNUMsbUVBQStEO0FBQy9ELDREQUFxRTtBQUNyRSx5REFBb0Q7QUFFcEQsTUFBTSxjQUFjO0lBRWxCLE1BQU0sQ0FBYztDQUNyQjtBQURDO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxLQUFLLENBQUMsTUFBTSxFQUFFLFdBQVcsQ0FBQyxDQUFDLFFBQVEsRUFBRSxDQUFDOzs4Q0FDMUM7QUFHdEIsTUFBTSxhQUFhO0lBRWpCLFNBQVMsQ0FBUztDQUNuQjtBQURDO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7O2dEQUN6QjtBQUdwQixNQUFNLGFBQWE7SUFFakIsUUFBUSxDQUFTO0lBR2pCLFFBQVEsQ0FBVTtJQUdsQixVQUFVLENBQVM7SUFHbkIsV0FBVyxDQUFVO0NBQ3RCO0FBVkM7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsQ0FBQzs7K0NBQzNCO0FBR2pCO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxLQUFLLENBQUMsRUFBRSxFQUFFLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsQ0FBQzs7K0NBQzFDO0FBR2xCO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxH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