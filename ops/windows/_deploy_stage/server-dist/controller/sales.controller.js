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
exports.SalesController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const sales_service_1 = require("../service/sales.service");
class SalesCreateDTO {
    name;
    phone;
    regions;
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], SalesCreateDTO.prototype, "name", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/)),
    __metadata("design:type", String)
], SalesCreateDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.string()).optional()),
    __metadata("design:type", Array)
], SalesCreateDTO.prototype, "regions", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], SalesCreateDTO.prototype, "status", void 0);
class SalesUpdateDTO {
    name;
    phone;
    regions;
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().max(64)),
    __metadata("design:type", String)
], SalesUpdateDTO.prototype, "name", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(11)),
    __metadata("design:type", String)
], SalesUpdateDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.string()).optional()),
    __metadata("design:type", Array)
], SalesUpdateDTO.prototype, "regions", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], SalesUpdateDTO.prototype, "status", void 0);
let SalesController = class SalesController {
    ctx;
    salesService;
    async list(status, keyword) {
        const list = await this.salesService.list({
            status: status === '0' || status === '1' ? Number(status) : undefined,
            keyword,
        });
        return (0, api_response_1.ok)({ list }, this.ctx.requestId);
    }
    async relations(id) {
        return (0, api_response_1.ok)(await this.salesService.listRelations(id), this.ctx.requestId);
    }
    async detail(id) {
        return (0, api_response_1.ok)(await this.salesService.getById(id), this.ctx.requestId);
    }
    async create(body) {
        return (0, api_response_1.ok)(await this.salesService.create(body), this.ctx.requestId);
    }
    async update(id, body) {
        return (0, api_response_1.ok)(await this.salesService.update(id, body), this.ctx.requestId);
    }
    async remove(id) {
        await this.salesService.delete(id);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
};
exports.SalesController = SalesController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], SalesController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", sales_service_1.SalesService)
], SalesController.prototype, "salesService", void 0);
__decorate([
    (0, core_1.Get)('/'),
    __param(0, (0, core_1.Query)('status')),
    __param(1, (0, core_1.Query)('keyword')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "list", null);
__decorate([
    (0, core_1.Get)('/:id/relations'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "relations", null);
__decorate([
    (0, core_1.Get)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "detail", null);
__decorate([
    (0, core_1.Post)('/'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SalesCreateDTO]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "create", null);
__decorate([
    (0, core_1.Put)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, SalesUpdateDTO]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "update", null);
__decorate([
    (0, core_1.Del)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "remove", null);
exports.SalesController = SalesController = __decorate([
    (0, core_1.Controller)('/v1/admin/sales', { middleware: [auth_middleware_1.AuthMiddleware] })
], SalesController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2FsZXMuY29udHJvbGxlci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3NyYy9jb250cm9sbGVyL3NhbGVzLmNvbnRyb2xsZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7O0FBQUEseUNBVXdCO0FBRXhCLGlEQUFvRDtBQUNwRCx5REFBNEM7QUFDNUMsbUVBQStEO0FBQy9ELDREQUF3RDtBQUV4RCxNQUFNLGNBQWM7SUFFbEIsSUFBSSxDQUFTO0lBR2IsS0FBSyxDQUFTO0lBR2QsT0FBTyxDQUFZO0lBR25CLE1BQU0sQ0FBVTtDQUNqQjtBQVZDO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7OzRDQUM5QjtBQUdiO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUMsT0FBTyxDQUFDLGVBQWUsQ0FBQyxDQUFDOzs2Q0FDdEQ7QUFHZDtJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsS0FBSyxFQUFFLENBQUMsS0FBSyxDQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsQ0FBQyxRQUFRLEVBQUUsQ0FBQzs7K0NBQ3hDO0FBR25CO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxLQUFLLENBQUMsQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDLFFBQVEsRUFBRSxDQUFDOzs4Q0FDL0I7QUFHbEIsTUFBTSxjQUFjO0lBRWxCLElBQUksQ0FBVTtJQUdkLEtBQUssQ0FBVTtJQUdmLE9BQU8sQ0FBWTtJQUduQixNQUFNLENBQVU7Q0FDakI7QUFWQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxDQUFDOzs0Q0FDN0I7QUFHZDtJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsS0FBSyxDQUFDLEVBQUUsRUFBRSxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7OzZDQUM1QztBQUdmO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxLQUFLLEVBQUUsQ0FBQyxLQUFLLENBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxDQUFDLFFBQVEsRUFBRSxDQUFDOzsrQ0FDeEM7QUFHbkI7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLEtBQUssQ0FBQyxDQUFDLEVBQUUsQ0FBQyxDQUFDLENBQUMsUUFBUSxFQUFFLENBQUM7OzhDQUMvQjtBQUlYLElBQU0sZUFBZSxHQUFyQixNQUFNLGVBQWU7SUFFMUIsR0FBRyxDQUFVO0lBR2IsWUFBWSxDQUFlO0lBR3JCLEFBQU4sS0FBSyxDQUFDLElBQUksQ0FDUyxNQUFlLEVBQ2QsT0FBZ0I7UUFFbEMsTUFBTSxJQUFJLEdBQUcsTUFBTSxJQUFJLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQztZQUN4QyxNQUFNLEVBQUUsTUFBTSxLQUFLLEdBQUcsSUFBSSxNQUFNLEtBQUssR0FBRyxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxDQUFDLFNBQVM7WUFDckUsT0FBTztTQUNSLENBQUMsQ0FBQztRQUNILE9BQU8sSUFBQSxpQkFBRSxFQUFDLEVBQUUsSUFBSSxFQUFFLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxTQUFTLENBQUMsQ0FBQztJQUMxQyxDQUFDO0lBR0ssQUFBTixLQUFLLENBQUMsU0FBUyxDQUFjLEVBQVU7UUFDckMsT0FBTyxJQUFBLGlCQUFFLEVBQUMsTUFBTSxJQUFJLENBQUMsWUFBWSxDQUFDLGFBQWEsQ0FBQyxFQUFFLENBQUMsRUFBRSxJQUFJLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDO0lBQzNFLENBQUM7SUFHSyxBQUFOLEtBQUssQ0FBQyxNQUFNLENBQWMsRUFBVTtRQUNsQyxPQUFPLElBQUEsaUJBQUUsRUFBQyxNQUFNLElBQUksQ0FBQyxZQUFZLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQyxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDLENBQUM7SUFDckUsQ0FBQztJQUdLLEFBQU4sS0FBSyxDQUFDLE1BQU0sQ0FBUyxJQUFvQjtRQUN2QyxPQUFPLElBQUEsaUJBQUUsRUFBQyxNQUFNLElBQUksQ0FBQyxZQUFZLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDLENBQUM7SUFDdEUsQ0FBQztJQUdLLEFBQU4sS0FBSyxDQUFDLE1BQU0sQ0FBYyxFQUFVLEVBQVUsSUFBb0I7UUFDaEUsT0FBTyxJQUFBLGlCQUFFLEVBQUMsTUFBTSxJQUFJLENBQUMsWUFBWSxDQUFDLE1BQU0sQ0FBQyxFQUFFLEVBQUUsSUFBSSxDQUFDLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxTQUFTLENBQUMsQ0FBQztJQUMxRSxDQUFDO0lBR0ssQUFBTixLQUFLLENBQUMsTUFBTSxDQUFjLEVBQVU7UUFDbEMsTUFBTSxJQUFJLENBQUMsWUFBWSxDQUFDLE1BQU0sQ0FBQyxFQUFFLENBQUMsQ0FBQztRQUNuQyxPQUFPLElBQUEsaUJBQUUsRUFBQyxFQUFFLEVBQUUsRUFBRSxJQUFJLEVBQUUsRUFBRSxJQUFJLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDO0lBQzlDLENBQUM7Q0FDRixDQUFBO0FBNUNZLDBDQUFlO0FBRTFCO0lBREMsSUFBQSxhQUFNLEdBQUU7OzRDQUNJO0FBR2I7SUFEQyxJQUFBLGFBQU0sR0FBRTs4QkFDSyw0QkFBWTtxREFBQztBQUdyQjtJQURMLElBQUEsVUFBRyxFQUFDLEdBQUcsQ0FBQztJQUVOLFdBQUEsSUFBQSxZQUFLLEVBQUMsUUFBUSxDQUFDLENBQUE7SUFDZixXQUFBLElBQUEsWUFBSyxFQUFDLFNBQVMsQ0FBQyxDQUFBOzs7OzJDQU9sQjtBQUdLO0lBREwsSUFBQSxVQUFHLEVBQUMsZ0JBQWdCLENBQUM7SUFDTCxXQUFBLElBQUEsWUFBSyxFQUFDLElBQUksQ0FBQyxDQUFBOzs7O2dEQUUzQjtBQUdLO0lBREwsSUFBQSxVQUFHLEVBQUMsTUFBTSxDQUFDO0lBQ0UsV0FBQSxJQUFBLFlBQUssRUFBQyxJQUFJLENBQUMsQ0FBQTs7Ozs2Q0FFeEI7QUFHSztJQURMLElBQUEsV0FBSSxFQUFDLEdBQUcsQ0FBQztJQUNJLFdBQUEsSUFBQSxXQUFJLEdBQUUsQ0FBQTs7cUNBQU8sY0FBYzs7NkNBRXhDO0FBR0s7SUFETCxJQUFBLFVBQUcsRUFBQyxNQUFNLENBQUM7SUFDRSxXQUFBLElBQUEsWUFBSyxFQUFDLElBQUksQ0FBQyxDQUFBO0lBQWMsV0FBQSxJQUFBLFdBQUksR0FBRSxDQUFBOzs2Q0FBTyxjQUFjOzs2Q0FFakU7QUFHSztJQURMLElBQUEsVUFBRyxFQUFDLE1BQU0sQ0FBQztJQUNFLFdBQUEsSUFBQSxZQUFLLEVBQUMsSUFBSSxDQUFDLENBQUE7Ozs7NkNBR3hCOzBCQTNDVSxlQUFlO0lBRDNCLElBQUEsaUJBQVUsRUFBQyxpQkFBaUIsRUFBRSxFQUFFLFVBQVUsRUFBRSxDQUFDLGdDQUFjLENBQUMsRUFBRSxDQUFDO0dBQ25ELGVBQWUsQ0E0QzNCIn0=