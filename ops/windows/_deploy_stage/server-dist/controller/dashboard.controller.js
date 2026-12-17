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
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardController = void 0;
const core_1 = require("@midwayjs/core");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const dashboard_service_1 = require("../service/dashboard.service");
let DashboardController = class DashboardController {
    ctx;
    dashboardService;
    async summary() {
        return (0, api_response_1.ok)(await this.dashboardService.getSummary(), this.ctx.requestId);
    }
};
exports.DashboardController = DashboardController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], DashboardController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", dashboard_service_1.DashboardService)
], DashboardController.prototype, "dashboardService", void 0);
__decorate([
    (0, core_1.Get)('/'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], DashboardController.prototype, "summary", null);
exports.DashboardController = DashboardController = __decorate([
    (0, core_1.Controller)('/v1/admin/dashboard', { middleware: [auth_middleware_1.AuthMiddleware] })
], DashboardController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZGFzaGJvYXJkLmNvbnRyb2xsZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29udHJvbGxlci9kYXNoYm9hcmQuY29udHJvbGxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBeUQ7QUFFekQseURBQTRDO0FBQzVDLG1FQUErRDtBQUMvRCxvRUFBZ0U7QUFHekQsSUFBTSxtQkFBbUIsR0FBekIsTUFBTSxtQkFBbUI7SUFFOUIsR0FBRyxDQUFVO0lBR2IsZ0JBQWdCLENBQW1CO0lBRzdCLEFBQU4sS0FBSyxDQUFDLE9BQU87UUFDWCxPQUFPLElBQUEsaUJBQUUsRUFBQyxNQUFNLElBQUksQ0FBQyxnQkFBZ0IsQ0FBQyxVQUFVLEVBQUUsRUFBRSxJQUFJLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDO0lBQzFFLENBQUM7Q0FDRixDQUFBO0FBWFksa0RBQW1CO0FBRTlCO0lBREMsSUFBQSxhQUFNLEdBQUU7O2dEQUNJO0FBR2I7SUFEQyxJQUFBLGFBQU0sR0FBRTs4QkFDUyxvQ0FBZ0I7NkRBQUM7QUFHN0I7SUFETCxJQUFBLFVBQUcsRUFBQyxHQUFHLENBQUM7Ozs7a0RBR1I7OEJBVlUsbUJBQW1CO0lBRC9CLElBQUEsaUJBQVUsRUFBQyxxQkFBcUIsRUFBRSxFQUFFLFVBQVUsRUFBRSxDQUFDLGdDQUFjLENBQUMsRUFBRSxDQUFDO0dBQ3ZELG1CQUFtQixDQVcvQiJ9