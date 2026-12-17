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
exports.DeviceCategoryController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const device_category_service_1 = require("../service/device-category.service");
class CategoryCreateDTO {
    name;
    sort;
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], CategoryCreateDTO.prototype, "name", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().optional()),
    __metadata("design:type", Number)
], CategoryCreateDTO.prototype, "sort", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], CategoryCreateDTO.prototype, "status", void 0);
class CategoryUpdateDTO {
    name;
    sort;
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().max(64)),
    __metadata("design:type", String)
], CategoryUpdateDTO.prototype, "name", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().optional()),
    __metadata("design:type", Number)
], CategoryUpdateDTO.prototype, "sort", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], CategoryUpdateDTO.prototype, "status", void 0);
let DeviceCategoryController = class DeviceCategoryController {
    ctx;
    deviceCategoryService;
    async list(enabledOnly, keyword) {
        const list = await this.deviceCategoryService.list({
            includeDisabled: enabledOnly !== '1',
            keyword,
        });
        return (0, api_response_1.ok)({ list }, this.ctx.requestId);
    }
    async detail(id) {
        const item = await this.deviceCategoryService.getById(id);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async create(body) {
        const item = await this.deviceCategoryService.create(body);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async update(id, body) {
        const item = await this.deviceCategoryService.update(id, body);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async remove(id) {
        await this.deviceCategoryService.delete(id);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
};
exports.DeviceCategoryController = DeviceCategoryController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], DeviceCategoryController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", device_category_service_1.DeviceCategoryService)
], DeviceCategoryController.prototype, "deviceCategoryService", void 0);
__decorate([
    (0, core_1.Get)('/'),
    __param(0, (0, core_1.Query)('enabledOnly')),
    __param(1, (0, core_1.Query)('keyword')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], DeviceCategoryController.prototype, "list", null);
__decorate([
    (0, core_1.Get)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], DeviceCategoryController.prototype, "detail", null);
__decorate([
    (0, core_1.Post)('/'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CategoryCreateDTO]),
    __metadata("design:returntype", Promise)
], DeviceCategoryController.prototype, "create", null);
__decorate([
    (0, core_1.Put)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, CategoryUpdateDTO]),
    __metadata("design:returntype", Promise)
], DeviceCategoryController.prototype, "update", null);
__decorate([
    (0, core_1.Del)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], DeviceCategoryController.prototype, "remove", null);
exports.DeviceCategoryController = DeviceCategoryController = __decorate([
    (0, core_1.Controller)('/v1/admin/device-categories', { middleware: [auth_middleware_1.AuthMiddleware] })
], DeviceCategoryController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZGV2aWNlLWNhdGVnb3J5LmNvbnRyb2xsZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29udHJvbGxlci9kZXZpY2UtY2F0ZWdvcnkuY29udHJvbGxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5Q0FVd0I7QUFFeEIsaURBQW9EO0FBQ3BELHlEQUE0QztBQUM1QyxtRUFBK0Q7QUFDL0QsZ0ZBQTJFO0FBRTNFLE1BQU0saUJBQWlCO0lBRXJCLElBQUksQ0FBUztJQUdiLElBQUksQ0FBVTtJQUdkLE1BQU0sQ0FBVTtDQUNqQjtBQVBDO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7OytDQUM5QjtBQUdiO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQzs7K0NBQ3JCO0FBR2Q7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLEtBQUssQ0FBQyxDQUFDLEVBQUUsQ0FBQyxDQUFDLENBQUMsUUFBUSxFQUFFLENBQUM7O2lEQUMvQjtBQUdsQixNQUFNLGlCQUFpQjtJQUVyQixJQUFJLENBQVU7SUFHZCxJQUFJLENBQVU7SUFHZCxNQUFNLENBQVU7Q0FDakI7QUFQQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxDQUFDOzsrQ0FDN0I7QUFHZDtJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUM7OytDQUNyQjtBQUdkO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxLQUFLLENBQUMsQ0FBQyxFQUFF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