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
exports.MpOrderController = void 0;
const core_1 = require("@midwayjs/core");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const order_service_1 = require("../service/order.service");
/** 小程序只读订单：按登录账号经线索关联，与留资手机号无关 */
let MpOrderController = class MpOrderController {
    ctx;
    orderService;
    async list(tab, page, pageSize) {
        const data = await this.orderService.listByMpUser({
            mpUserId: this.ctx.user.userId,
            tab: tab || 'all',
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        });
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    async detail(id) {
        const item = await this.orderService.getByIdForMpUser(id, this.ctx.user.userId);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
};
exports.MpOrderController = MpOrderController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], MpOrderController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", order_service_1.OrderService)
], MpOrderController.prototype, "orderService", void 0);
__decorate([
    (0, core_1.Get)('/orders', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Query)('tab')),
    __param(1, (0, core_1.Query)('page')),
    __param(2, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], MpOrderController.prototype, "list", null);
__decorate([
    (0, core_1.Get)('/orders/:id', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], MpOrderController.prototype, "detail", null);
exports.MpOrderController = MpOrderController = __decorate([
    (0, core_1.Controller)('/v1/mp')
], MpOrderController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibXAtb3JkZXIuY29udHJvbGxlci5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3NyYy9jb250cm9sbGVyL21wLW9yZGVyLmNvbnRyb2xsZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7O0FBQUEseUNBQXVFO0FBRXZFLHlEQUE0QztBQUM1QyxtRUFBK0Q7QUFDL0QsNERBQXdEO0FBRXhELGtDQUFrQztBQUUzQixJQUFNLGlCQUFpQixHQUF2QixNQUFNLGlCQUFpQjtJQUU1QixHQUFHLENBQVU7SUFHYixZQUFZLENBQWU7SUFHckIsQUFBTixLQUFLLENBQUMsSUFBSSxDQUNNLEdBQVksRUFDWCxJQUFhLEVBQ1QsUUFBaUI7UUFFcEMsTUFBTSxJQUFJLEdBQUcsTUFBTSxJQUFJLENBQUMsWUFBWSxDQUFDLFlBQVksQ0FBQztZQUNoRCxRQUFRLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxJQUFJLENBQUMsTUFBTTtZQUM5QixHQUFHLEVBQUUsR0FBRyxJQUFJLEtBQUs7WUFDakIsSUFBSSxFQUFFLElBQUksQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDO1lBQzdCLFFBQVEsRUFBRSxRQUFRLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxRQUFRLENBQUMsQ0FBQyxDQUFDLENBQUMsRUFBRTtTQUMzQyxDQUFDLENBQUM7UUFDSCxPQUFPLElBQUEsaUJBQUUsRUFBQyxJQUFJLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxTQUFTLENBQUMsQ0FBQztJQUN0QyxDQUFDO0lBR0ssQUFBTixLQUFLLENBQUMsTUFBTSxDQUFjLEVBQVU7UUFDbEMsTUFBTSxJQUFJLEdBQUcsTUFBTSxJQUFJLENBQUMsWUFBWSxDQUFDLGdCQUFnQixDQUNuRCxFQUFFLEVBQ0YsSUFBSSxDQUFDLEdBQUcsQ0FBQyxJQUFJLENBQUMsTUFBTSxDQUNyQixDQUFDO1FBQ0YsT0FBTyxJQUFBLGlCQUFFLEVBQUMsSUFBSSxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDLENBQUM7SUFDdEMsQ0FBQztDQUNGLENBQUE7QUE5QlksOENBQWlCO0FBRTVCO0lBREMsSUFBQSxhQUFNLEdBQUU7OzhDQUNJO0FBR2I7SUFEQyxJQUFBLGFBQU0sR0FBRTs4QkFDSyw0QkFBWTt1REFBQztBQUdyQjtJQURMLElBQUEsVUFBRyxFQUFDLFNBQVMsRUFBRSxFQUFFLFVBQVUsRUFBRSxDQUFDLGdDQUFjLENBQUMsRUFBRSxDQUFDO0lBRTlDLFdBQUEsSUFBQSxZQUFLLEVBQUMsS0FBSyxDQUFDLENBQUE7SUFDWixXQUFBLElBQUEsWUFBSyxFQUFDLE1BQU0sQ0FBQyxDQUFBO0lBQ2IsV0FBQSxJQUFBLFlBQUssRUFBQyxVQUFVLENBQUMsQ0FBQTs7Ozs2Q0FTbkI7QUFHSztJQURMLElBQUEsVUFBRyxFQUFDLGFBQWEsRUFBRSxFQUFFLFVBQVUsRUFBRSxDQUFDLGdDQUFjLENBQUMsRUFBRSxDQUFDO0lBQ3ZDLFdBQUEsSUFBQSxZQUFLLEVBQUMsSUFBSSxDQUFDLENBQUE7Ozs7K0NBTXhCOzRCQTdCVSxpQkFBaUI7SUFEN0IsSUFBQSxpQkFBVSxFQUFDLFFBQVEsQ0FBQztHQUNSLGlCQUFpQixDQThCN0IifQ==