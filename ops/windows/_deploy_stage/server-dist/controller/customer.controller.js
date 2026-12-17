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
exports.CustomerController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const customer_service_1 = require("../service/customer.service");
const field_limits_1 = require("../common/field-limits");
class CustomerUpdateDTO {
    name;
    contactName;
    phone;
    city;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().max(128)),
    __metadata("design:type", String)
], CustomerUpdateDTO.prototype, "name", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(64)),
    __metadata("design:type", String)
], CustomerUpdateDTO.prototype, "contactName", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.phone)),
    __metadata("design:type", String)
], CustomerUpdateDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(64)),
    __metadata("design:type", String)
], CustomerUpdateDTO.prototype, "city", void 0);
let CustomerController = class CustomerController {
    ctx;
    customerService;
    async list(type, keyword, page, pageSize) {
        const data = await this.customerService.list({
            type,
            keyword,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        });
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    async detail(id) {
        return (0, api_response_1.ok)(await this.customerService.getById(id), this.ctx.requestId);
    }
    async update(id, body) {
        return (0, api_response_1.ok)(await this.customerService.update(id, body), this.ctx.requestId);
    }
};
exports.CustomerController = CustomerController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], CustomerController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", customer_service_1.CustomerService)
], CustomerController.prototype, "customerService", void 0);
__decorate([
    (0, core_1.Get)('/'),
    __param(0, (0, core_1.Query)('type')),
    __param(1, (0, core_1.Query)('keyword')),
    __param(2, (0, core_1.Query)('page')),
    __param(3, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "list", null);
__decorate([
    (0, core_1.Get)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "detail", null);
__decorate([
    (0, core_1.Put)('/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, CustomerUpdateDTO]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "update", null);
exports.CustomerController = CustomerController = __decorate([
    (0, core_1.Controller)('/v1/admin/customers', { middleware: [auth_middleware_1.AuthMiddleware] })
], CustomerController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY3VzdG9tZXIuY29udHJvbGxlci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3NyYy9jb250cm9sbGVyL2N1c3RvbWVyLmNvbnRyb2xsZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7O0FBQUEseUNBUXdCO0FBRXhCLGlEQUFvRDtBQUNwRCx5REFBNEM7QUFDNUMsbUVBQStEO0FBQy9ELGtFQUE4RDtBQUM5RCx5REFBb0Q7QUFFcEQsTUFBTSxpQkFBaUI7SUFFckIsSUFBSSxDQUFVO0lBR2QsV0FBVyxDQUFpQjtJQUc1QixLQUFLLENBQWlCO0lBR3RCLElBQUksQ0FBaUI7Q0FDdEI7QUFWQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsR0FBRyxDQUFDLEdBQUcsQ0FBQyxDQUFDOzsrQ0FDOUI7QUFHZDtJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsS0FBSyxDQUFDLEVBQUUsRUFBRSxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7O3NEQUMvQjtBQUc1QjtJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsS0FBSyxDQUFDLEVBQUUsRUFBRSxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMseUJBQVUsQ0FBQyxLQUFLLENBQUMsQ0FBQzs7Z0RBQ25EO0FBR3RCO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxLQUFLLENBQUMsRUFBRSxFQUFFLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQzs7K0NBQ3RDO0FBSWhCLElBQU0sa0JBQWtCLEdBQXhCLE1BQU0sa0JBQWtCO0lBRTdCLEdBQUcsQ0FBVTtJQUdiLGVBQWUsQ0FBa0I7SUFHM0IsQUFBTixLQUFLLENBQUMsSUFBSSxDQUNPLElBQWEsRUFDVixPQUFnQixFQUNuQixJQUFhLEVBQ1QsUUFBaUI7UUFFcEMsTUFBTSxJQUFJLEdBQUcsTUFBTSxJQUFJLENBQUMsZUFBZSxDQUFDLElBQUksQ0FBQztZQUMzQyxJQUFJO1lBQ0osT0FBTztZQUNQLElBQUksRUFBRSxJQUFJLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQztZQUM3QixRQUFRLEVBQUUsUUFBUSxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDLENBQUMsQ0FBQyxDQUFDLEVBQUU7U0FDM0MsQ0FBQyxDQUFDO1FBQ0gsT0FBTyxJQUFBLGlCQUFFLEVBQUMsSUFBSSxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDLENBQUM7SUFDdEMsQ0FBQztJQUdLLEFBQU4sS0FBSyxDQUFDLE1BQU0sQ0FBYyxFQUFVO1FBQ2xDLE9BQU8sSUFBQSxpQkFBRSxFQUFDLE1BQU0sSUFBSSxDQUFDLGVBQWUsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxTQUFTLENBQUMsQ0FBQztJQUN4RSxDQUFDO0lBR0ssQUFBTixLQUFLLENBQUMsTUFBTSxDQUFjLEVBQVUsRUFBVSxJQUF1QjtRQUNuRSxPQUFPLElBQUEsaUJBQUUsRUFBQyxNQUFNLElBQUksQ0FBQyxlQUFlLENBQUMsTUFBTSxDQUFDLEVBQUUsRUFBRSxJQUFJLENBQUMsRUFBRSxJQUFJLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDO0lBQzdFLENBQUM7Q0FDRixDQUFBO0FBaENZLGdEQUFrQjtBQUU3QjtJQURDLElBQUEsYUFBTSxHQUFFOzsrQ0FDSTtBQUdiO0lBREMsSUFBQSxhQUFNLEdBQUU7OEJBQ1Esa0NBQWU7MkRBQUM7QUFHM0I7SUFETCxJQUFBLFVBQUcsRUFBQyxHQUFHLENBQUM7SUFFTixXQUFBLElBQUEsWUFBSyxFQUFDLE1BQU0sQ0FBQyxDQUFBO0lBQ2IsV0FBQSxJQUFBLFlBQUssRUFBQyxTQUFTLENBQUMsQ0FBQTtJQUNoQixXQUFBLElBQUEsWUFBSyxFQUFDLE1BQU0sQ0FBQyxDQUFBO0lBQ2IsV0FBQSxJQUFBLFlBQUssRUFBQyxVQUFVLENBQUMsQ0FBQTs7Ozs4Q0FTbkI7QUFHSztJQURMLElBQUEsVUFBRyxFQUFDLE1BQU0sQ0FBQztJQUNFLFdBQUEsSUFBQSxZQUFLLEVBQUMsSUFBSSxDQUFDLENBQUE7Ozs7Z0RBRXhCO0FBR0s7SUFETCxJQUFBLFVBQUcsRUFBQyxNQUFNLENBQUM7SUFDRSxXQUFBLElBQUEsWUFBSyxFQUFDLElBQUksQ0FBQyxDQUFBO0lBQWMsV0FBQSxJQUFBLFdBQUksR0FBRSxDQUFBOzs2Q0FBTyxpQkFBaUI7O2dEQUVwRTs2QkEvQlUsa0JBQWtCO0lBRDlCLElBQUEsaUJBQVUsRUFBQyxxQkFBcUIsRUFBRSxFQUFFLFVBQVUsRUFBRSxDQUFDLGdDQUFjLENBQUMsRUFBRSxDQUFDO0dBQ3ZELGtCQUFrQixDQWdDOUIifQ==