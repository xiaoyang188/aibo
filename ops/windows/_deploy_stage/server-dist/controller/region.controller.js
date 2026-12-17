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
exports.RegionController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const region_service_1 = require("../service/region.service");
class RegionCreateDTO {
    name;
    cities;
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], RegionCreateDTO.prototype, "name", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.string()).optional()),
    __metadata("design:type", Array)
], RegionCreateDTO.prototype, "cities", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], RegionCreateDTO.prototype, "status", void 0);
class RegionUpdateDTO {
    name;
    cities;
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().max(64)),
    __metadata("design:type", String)
], RegionUpdateDTO.prototype, "name", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.string()).optional()),
    __metadata("design:type", Array)
], RegionUpdateDTO.prototype, "cities", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], RegionUpdateDTO.prototype, "status", void 0);
let RegionController = class RegionController {
    ctx;
    regionService;
    async list(status, keyword) {
        const list = await this.regionService.list({
            status: status === '0' || status === '1' ? Number(status) : undefined,
            keyword,
        });
        return (0, api_response_1.ok)({ list }, this.ctx.requestId);
    }
    async detail(id) {
        return (0, api_response_1.ok)(await this.regionService.getById(id), this.ctx.requestId);
    }
    async create(body) {
        return (0, api_response_1.ok)(await this.regionService.create(body), this.ctx.requestId);
    }
    async update(id, body) {
        return (0, api_response_1.ok)(await this.regionService.update(id, body), this.ctx.requestId);
    }
    async remove(id) {
        await this.regionService.delete(id);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
};
exports.RegionController = RegionController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], RegionController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", region_service_1.RegionService)
], RegionController.prototype, "regionService", void 0);
__decorate([
    (0, core_1.Get)('/'),
    __param(0, (0, core_1.Query)('status')),
    __param(1, (0, core_1.Query)('keyword')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], RegionController.prototype, "list", null);
__decorate([
    (0, core_1.Get)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], RegionController.prototype, "detail", null);
__decorate([
    (0, core_1.Post)('/'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [RegionCreateDTO]),
    __metadata("design:returntype", Promise)
], RegionController.prototype, "create", null);
__decorate([
    (0, core_1.Put)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, RegionUpdateDTO]),
    __metadata("design:returntype", Promise)
], RegionController.prototype, "update", null);
__decorate([
    (0, core_1.Del)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], RegionController.prototype, "remove", null);
exports.RegionController = RegionController = __decorate([
    (0, core_1.Controller)('/v1/admin/regions', { middleware: [auth_middleware_1.AuthMiddleware] })
], RegionController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicmVnaW9uLmNvbnRyb2xsZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29udHJvbGxlci9yZWdpb24uY29udHJvbGxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5Q0FVd0I7QUFFeEIsaURBQW9EO0FBQ3BELHlEQUE0QztBQUM1QyxtRUFBK0Q7QUFDL0QsOERBQTBEO0FBRTFELE1BQU0sZUFBZTtJQUVuQixJQUFJLENBQVM7SUFHYixNQUFNLENBQVk7SUFHbEIsTUFBTSxDQUFVO0NBQ2pCO0FBUEM7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQzs7NkNBQzlCO0FBR2I7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLEtBQUssRUFBRSxDQUFDLEtBQUssQ0FBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLENBQUMsUUFBUSxFQUFFLENBQUM7OytDQUN6QztBQUdsQjtJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsS0FBSyxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQyxRQUFRLEVBQUUsQ0FBQzs7K0NBQy9CO0FBR2xCLE1BQU0sZUFBZTtJQUVuQixJQUFJLENBQVU7SUFHZCxNQUFNLENBQVk7SUFHbEIsTUFBTSxDQUFVO0NBQ2pCO0FBUEM7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQzs7NkNBQzdCO0FBR2Q7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLEtBQUssRUFBRSxDQUFDLEtBQUssQ0FBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLENBQUMsUUFBUSxFQUFFLENBQUM7OytDQUN6QztBQUdsQjtJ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