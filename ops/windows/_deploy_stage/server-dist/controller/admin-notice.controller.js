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
exports.AdminNoticeController = void 0;
const core_1 = require("@midwayjs/core");
const stream_1 = require("stream");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const admin_notice_service_1 = require("../service/admin-notice.service");
const admin_notice_stream_service_1 = require("../service/admin-notice-stream.service");
let AdminNoticeController = class AdminNoticeController {
    ctx;
    adminNoticeService;
    adminNoticeStreamService;
    async stream() {
        const stream = new stream_1.PassThrough();
        this.ctx.status = 200;
        this.ctx.set('Content-Type', 'text/event-stream; charset=utf-8');
        this.ctx.set('Cache-Control', 'no-cache, no-transform');
        this.ctx.set('Connection', 'keep-alive');
        this.ctx.set('X-Accel-Buffering', 'no');
        this.ctx.body = stream;
        const clientId = this.adminNoticeStreamService.register(stream);
        this.ctx.req.on('close', () => {
            this.adminNoticeStreamService.unregister(clientId);
        });
    }
    async list(limit) {
        return (0, api_response_1.ok)(await this.adminNoticeService.list(limit ? Number(limit) : 20), this.ctx.requestId);
    }
    async markAllRead() {
        return (0, api_response_1.ok)(await this.adminNoticeService.markAllRead(), this.ctx.requestId);
    }
    async markRead(id) {
        return (0, api_response_1.ok)(await this.adminNoticeService.markRead(id), this.ctx.requestId);
    }
    async clear() {
        return (0, api_response_1.ok)(await this.adminNoticeService.clearAll(), this.ctx.requestId);
    }
};
exports.AdminNoticeController = AdminNoticeController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], AdminNoticeController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", admin_notice_service_1.AdminNoticeService)
], AdminNoticeController.prototype, "adminNoticeService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", admin_notice_stream_service_1.AdminNoticeStreamService)
], AdminNoticeController.prototype, "adminNoticeStreamService", void 0);
__decorate([
    (0, core_1.Get)('/stream'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminNoticeController.prototype, "stream", null);
__decorate([
    (0, core_1.Get)('/'),
    __param(0, (0, core_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminNoticeController.prototype, "list", null);
__decorate([
    (0, core_1.Put)('/read-all'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminNoticeController.prototype, "markAllRead", null);
__decorate([
    (0, core_1.Put)('/:id/read'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminNoticeController.prototype, "markRead", null);
__decorate([
    (0, core_1.Post)('/clear'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminNoticeController.prototype, "clear", null);
exports.AdminNoticeController = AdminNoticeController = __decorate([
    (0, core_1.Controller)('/v1/admin/notices', { middleware: [auth_middleware_1.AuthMiddleware] })
], AdminNoticeController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYWRtaW4tbm90aWNlLmNvbnRyb2xsZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29udHJvbGxlci9hZG1pbi1ub3RpY2UuY29udHJvbGxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5Q0FRd0I7QUFFeEIsbUNBQXFDO0FBQ3JDLHlEQUE0QztBQUM1QyxtRUFBK0Q7QUFDL0QsMEVBQXFFO0FBQ3JFLHdGQUFrRjtBQUczRSxJQUFNLHFCQUFxQixHQUEzQixNQUFNLHFCQUFxQjtJQUVoQyxHQUFHLENBQVU7SUFHYixrQkFBa0IsQ0FBcUI7SUFHdkMsd0JBQXdCLENBQTJCO0lBRzdDLEFBQU4sS0FBSyxDQUFDLE1BQU07UUFDVixNQUFNLE1BQU0sR0FBRyxJQUFJLG9CQUFXLEVBQUUsQ0FBQztRQUNqQyxJQUFJLENBQUMsR0FBRyxDQUFDLE1BQU0sR0FBRyxHQUFHLENBQUM7UUFDdEIsSUFBSSxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsY0FBYyxFQUFFLGtDQUFrQyxDQUFDLENBQUM7UUFDakUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsZUFBZSxFQUFFLHdCQUF3QixDQUFDLENBQUM7UUFDeEQsSUFBSSxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsWUFBWSxFQUFFLFlBQVksQ0FBQyxDQUFDO1FBQ3pDLElBQUksQ0FBQyxHQUFHLENBQUMsR0FBRyxDQUFDLG1CQUFtQixFQUFFLElBQUksQ0FBQyxDQUFDO1FBQ3hDLElBQUksQ0FBQyxHQUFHLENBQUMsSUFBSSxHQUFHLE1BQU0sQ0FBQztRQUV2QixNQUFNLFFBQVEsR0FBRyxJQUFJLENBQUMsd0JBQXdCLENBQUMsUUFBUSxDQUFDLE1BQU0sQ0FBQyxDQUFDO1FBQ2hFLElBQUksQ0FBQyxHQUFHLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxPQUFPLEVBQUUsR0FBRyxFQUFFO1lBQzVCLElBQUksQ0FBQyx3QkFBd0IsQ0FBQyxVQUFVLENBQUMsUUFBUSxDQUFDLENBQUM7UUFDckQsQ0FBQyxDQUFDLENBQUM7SUFDTCxDQUFDO0lBR0ssQUFBTixLQUFLLENBQUMsSUFBSSxDQUFpQixLQUFjO1FBQ3ZDLE9BQU8sSUFBQSxpQkFBRSxFQUNQLE1BQU0sSUFBSSxDQUFDLGtCQUFrQixDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUMsRUFBRSxDQUFDLEVBQzlELElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUNuQixDQUFDO0lBQ0osQ0FBQztJQUdLLEFBQU4sS0FBSyxDQUFDLFdBQVc7UUFDZixPQUFPLElBQUEsaUJBQUUsRUFDUCxNQUFNLElBQUksQ0FBQyxrQkFBa0IsQ0FBQyxXQUFXLEVBQUUsRUFDM0MsSUFBSSxDQUFDLEdBQUcsQ0FBQyxTQUFTLENBQ25CLENBQUM7SUFDSixDQUFDO0lBR0ssQUFBTixLQUFLLENBQUMsUUFBUSxDQUFjLEVBQVU7UUFDcEMsT0FBTyxJQUFBLGlCQUFFLEVBQUMsTUFBTSxJQUFJLENBQUMsa0JBQWtCLENBQUMsUUFBUSxDQUFDLEVBQUUsQ0FBQyxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDLENBQUM7SUFDNUUsQ0FBQztJQUdLLEFBQU4sS0FBSyxDQUFDLEtBQUs7UUFDVCxPQUFPLElBQUEsaUJBQUUsRUFBQyxNQUFNLElBQUksQ0FBQyxrQkFBa0IsQ0FBQyxRQUFRLEVBQUUsRUFBRSxJQUFJLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQyxDQUFDO0lBQzFFLENBQUM7Q0FDRixDQUFBO0FBbkRZLHNEQUFxQjtBQUVoQztJQURDLElBQUEsYUFBTSxHQUFFOztrREFDSTtBQUdiO0lBREMsSUFBQSxhQUFNLEdBQUU7OEJBQ1cseUNBQWtCO2lFQUFDO0FBR3ZDO0lBREMsSUFBQSxhQUFNLEdBQUU7OEJBQ2lCLHNEQUF3Qjt1RUFBQztBQUc3QztJQURMLElBQUEsVUFBRyxFQUFDLFNBQVMsQ0FBQzs7OzttREFjZDtBQUdLO0lBREwsSUFBQSxVQUFHLEVBQUMsR0FBRyxDQUFDO0lBQ0csV0FBQSxJQUFBLFlBQUssRUFBQyxPQUFPLENBQUMsQ0FBQTs7OztpREFLekI7QUFHSztJQURMLElBQUEsVUFBRyxFQUFDLFdBQVcsQ0FBQzs7Ozt3REFNaEI7QUFHSztJQURMLElBQUEsVUFBRyxFQUFDLFdBQVcsQ0FBQztJQUNELFdBQUEsSUFBQSxZQUFLLEVBQUMsSUFBSSxDQUFDLENBQUE7Ozs7cURBRTFCO0FBR0s7SUFETCxJQUFBLFdBQUksRUFBQyxRQUFRLENBQUM7Ozs7a0RBR2Q7Z0NBbERVLHFCQUFxQjtJQURqQyxJQUFBLGlCQUFVLEVBQUMsbUJBQW1CLEVBQUUsRUFBRSxVQUFVLEVBQUUsQ0FBQyxnQ0FBYyxDQUFDLEVBQUUsQ0FBQztHQUNyRCxxQkFBcUIsQ0FtRGpDIn0=