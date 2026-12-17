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
exports.MpMessageController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const mp_message_service_1 = require("../service/mp-message.service");
class ReadAllDTO {
    category;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string()
        .valid('platform', 'system', 'order', 'all')
        .optional()
        .allow('', null)),
    __metadata("design:type", String)
], ReadAllDTO.prototype, "category", void 0);
/** 方法级 Auth，避免与同前缀其它 Controller 的 options 冲突 */
let MpMessageController = class MpMessageController {
    ctx;
    mpMessageService;
    async list(category, page, pageSize) {
        const data = await this.mpMessageService.list({
            userId: this.ctx.user.userId,
            category,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        });
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    async unreadCount() {
        const count = await this.mpMessageService.countUnread(this.ctx.user.userId);
        return (0, api_response_1.ok)({ count }, this.ctx.requestId);
    }
    async detail(id) {
        const item = await this.mpMessageService.getDetail(this.ctx.user.userId, id);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async readAll(body) {
        const category = body?.category && body.category !== 'all' ? body.category : undefined;
        const data = await this.mpMessageService.markAllRead(this.ctx.user.userId, category);
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    async remove(id) {
        const data = await this.mpMessageService.softDelete(this.ctx.user.userId, id);
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
};
exports.MpMessageController = MpMessageController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], MpMessageController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mp_message_service_1.MpMessageService)
], MpMessageController.prototype, "mpMessageService", void 0);
__decorate([
    (0, core_1.Get)('/messages', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Query)('category')),
    __param(1, (0, core_1.Query)('page')),
    __param(2, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], MpMessageController.prototype, "list", null);
__decorate([
    (0, core_1.Get)('/messages/unread-count', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MpMessageController.prototype, "unreadCount", null);
__decorate([
    (0, core_1.Get)('/messages/:id', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], MpMessageController.prototype, "detail", null);
__decorate([
    (0, core_1.Post)('/messages/read-all', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ReadAllDTO]),
    __metadata("design:returntype", Promise)
], MpMessageController.prototype, "readAll", null);
__decorate([
    (0, core_1.Post)('/messages/:id/delete', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], MpMessageController.prototype, "remove", null);
exports.MpMessageController = MpMessageController = __decorate([
    (0, core_1.Controller)('/v1/mp')
], MpMessageController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibXAtbWVzc2FnZS5jb250cm9sbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbnRyb2xsZXIvbXAtbWVzc2FnZS5jb250cm9sbGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQVF3QjtBQUV4QixpREFBb0Q7QUFDcEQseURBQTRDO0FBQzVDLG1FQUErRDtBQUMvRCxzRUFBaUU7QUFFakUsTUFBTSxVQUFVO0lBT2QsUUFBUSxDQUFVO0NBQ25CO0FBREM7SUFOQyxJQUFBLGVBQUksRUFDSCxtQkFBUSxDQUFDLE1BQU0sRUFBRTtTQUNkLEtBQUssQ0FBQyxVQUFVLEVBQUUsUUFBUSxFQUFFLE9BQU8sRUFBRSxLQUFLLENBQUM7U0FDM0MsUUFBUSxFQUFFO1NBQ1YsS0FBSyxDQUFDLEVBQUUsRUFBRSxJQUFJLENBQUMsQ0FDbkI7OzRDQUNpQjtBQUdwQixnREFBZ0Q7QUFFekMsSUFBTSxtQkFBbUIsR0FBekIsTUFBTSxtQkFBbUI7SUFFOUIsR0FBRyxDQUFVO0lBR2IsZ0JBQWdCLENBQW1CO0lBRzdCLEFBQU4sS0FBSyxDQUFDLElBQUksQ0FDVyxRQUFpQixFQUNyQixJQUFhLEVBQ1QsUUFBaUI7UUFFcEMsTUFBTSxJQUFJLEdBQUcsTUFBTSxJQUFJLENBQUMsZ0JBQWdCLENBQUMsSUFBSSxDQUFDO1lBQzVDLE1BQU0sRUFBRSxJQUFJLENBQUMsR0FBRyxDQUFDLElBQUksQ0FBQyxNQUFNO1lBQzVCLFFBQVE7WUFDUixJQUFJLEVBQUUsSUFBSSxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUM7WUFDN0IsUUFBUSxFQUFFLFFBQVEsQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLFFBQVEsQ0FBQyxDQUFDLENBQUMsQ0FBQyxFQUFFO1NBQzNDLENBQUMsQ0FBQztRQUNILE9BQU8sSUFBQSxpQkFBRSxFQUFDLElBQUksRUFBRSxJQUFJLENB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