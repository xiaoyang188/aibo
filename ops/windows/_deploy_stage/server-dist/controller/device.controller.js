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
exports.DeviceController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const device_service_1 = require("../service/device.service");
class DeviceCreateDTO {
    name;
    categoryId;
    monthlyRent;
    status;
    regions;
    coverKey;
    coverUrl;
    gallery;
    video;
    detailHtml;
    specs;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(128)),
    __metadata("design:type", String)
], DeviceCreateDTO.prototype, "name", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required()),
    __metadata("design:type", String)
], DeviceCreateDTO.prototype, "categoryId", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().required().min(0)),
    __metadata("design:type", Number)
], DeviceCreateDTO.prototype, "monthlyRent", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], DeviceCreateDTO.prototype, "status", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.string()).optional()),
    __metadata("design:type", Array)
], DeviceCreateDTO.prototype, "regions", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('').max(255)),
    __metadata("design:type", String)
], DeviceCreateDTO.prototype, "coverKey", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('').max(2048)),
    __metadata("design:type", String)
], DeviceCreateDTO.prototype, "coverUrl", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.object()).optional()),
    __metadata("design:type", Array)
], DeviceCreateDTO.prototype, "gallery", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.object().optional().allow(null)),
    __metadata("design:type", Object)
], DeviceCreateDTO.prototype, "video", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('')),
    __metadata("design:type", String)
], DeviceCreateDTO.prototype, "detailHtml", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.object()).optional()),
    __metadata("design:type", Array)
], DeviceCreateDTO.prototype, "specs", void 0);
class DeviceUpdateDTO {
    name;
    categoryId;
    monthlyRent;
    status;
    regions;
    coverKey;
    coverUrl;
    gallery;
    video;
    detailHtml;
    specs;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().max(128)),
    __metadata("design:type", String)
], DeviceUpdateDTO.prototype, "name", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional()),
    __metadata("design:type", String)
], DeviceUpdateDTO.prototype, "categoryId", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().optional().min(0)),
    __metadata("design:type", Number)
], DeviceUpdateDTO.prototype, "monthlyRent", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], DeviceUpdateDTO.prototype, "status", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.string()).optional()),
    __metadata("design:type", Array)
], DeviceUpdateDTO.prototype, "regions", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow(null, '').max(255)),
    __metadata("design:type", String)
], DeviceUpdateDTO.prototype, "coverKey", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow(null, '').max(2048)),
    __metadata("design:type", String)
], DeviceUpdateDTO.prototype, "coverUrl", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.object()).optional().allow(null)),
    __metadata("design:type", Array)
], DeviceUpdateDTO.prototype, "gallery", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.object().optional().allow(null)),
    __metadata("design:type", Object)
], DeviceUpdateDTO.prototype, "video", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow(null, '')),
    __metadata("design:type", String)
], DeviceUpdateDTO.prototype, "detailHtml", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.object()).optional().allow(null)),
    __metadata("design:type", Array)
], DeviceUpdateDTO.prototype, "specs", void 0);
class DeviceStatusDTO {
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).required()),
    __metadata("design:type", Number)
], DeviceStatusDTO.prototype, "status", void 0);
let DeviceController = class DeviceController {
    ctx;
    deviceService;
    async list(categoryId, status, keyword, page, pageSize) {
        const data = await this.deviceService.list({
            categoryId: categoryId || undefined,
            status: status === '0' || status === '1' ? Number(status) : undefined,
            keyword,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        });
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    async detail(id) {
        const item = await this.deviceService.getById(id);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async create(body) {
        const item = await this.deviceService.create(body);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async update(id, body) {
        const item = await this.deviceService.update(id, body);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async setStatus(id, body) {
        const item = await this.deviceService.setStatus(id, body.status);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async remove(id) {
        await this.deviceService.delete(id);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
};
exports.DeviceController = DeviceController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], DeviceController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", device_service_1.DeviceService)
], DeviceController.prototype, "deviceService", void 0);
__decorate([
    (0, core_1.Get)('/'),
    __param(0, (0, core_1.Query)('categoryId')),
    __param(1, (0, core_1.Query)('status')),
    __param(2, (0, core_1.Query)('keyword')),
    __param(3, (0, core_1.Query)('page')),
    __param(4, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], DeviceController.prototype, "list", null);
__decorate([
    (0, core_1.Get)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], DeviceController.prototype, "detail", null);
__decorate([
    (0, core_1.Post)('/'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [DeviceCreateDTO]),
    __metadata("design:returntype", Promise)
], DeviceController.prototype, "create", null);
__decorate([
    (0, core_1.Put)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, DeviceUpdateDTO]),
    __metadata("design:returntype", Promise)
], DeviceController.prototype, "update", null);
__decorate([
    (0, core_1.Post)('/:id/status'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, DeviceStatusDTO]),
    __metadata("design:returntype", Promise)
], DeviceController.prototype, "setStatus", null);
__decorate([
    (0, core_1.Del)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], DeviceController.prototype, "remove", null);
exports.DeviceController = DeviceController = __decorate([
    (0, core_1.Controller)('/v1/admin/devices', { middleware: [auth_middleware_1.AuthMiddleware] })
], DeviceController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZGV2aWNlLmNvbnRyb2xsZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29udHJvbGxlci9kZXZpY2UuY29udHJvbGxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5Q0FVd0I7QUFFeEIsaURBQW9EO0FBQ3BELHlEQUE0QztBQUM1QyxtRUFBK0Q7QUFDL0QsOERBQW9HO0FBRXBHLE1BQU0sZUFBZTtJQUVuQixJQUFJLENBQVM7SUFHYixVQUFVLENBQVM7SUFHbkIsV0FBVyxDQUFTO0lBR3BCLE1BQU0sQ0FBVTtJQUdoQixPQUFPLENBQVk7SUFHbkIsUUFBUSxDQUFVO0lBR2xCLFFBQVEsQ0FBVTtJQUdsQixPQUFPLENBQXVCO0lBRzlCLEtBQUssQ0FBc0I7SUFHM0IsVUFBVSxDQUFVO0lBR3BCLEtBQUssQ0FBc0M7Q0FDNUM7QUEvQkM7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsQ0FBQzs7NkNBQy9CO0FBR2I7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDOzttREFDaEI7QUFHbkI7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsQ0FBQzs7b0RBQ3RCO0FBR3BCO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxLQUFLLENBQUMsQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDLFFBQVEsRUFBRSxDQUFDOzsrQ0FDL0I7QUFHaEI7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLEtBQUssRUFBRSxDQUFDLEtBQUssQ0FBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLENBQUMsUUFBUSxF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