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
exports.MpCartController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const mp_cart_service_1 = require("../service/mp-cart.service");
class CartAddDTO {
    deviceId;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(32)),
    __metadata("design:type", String)
], CartAddDTO.prototype, "deviceId", void 0);
class CartUpdateDTO {
    qty;
    checked;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().optional().min(1).max(999)),
    __metadata("design:type", Number)
], CartUpdateDTO.prototype, "qty", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.boolean().optional()),
    __metadata("design:type", Boolean)
], CartUpdateDTO.prototype, "checked", void 0);
class CartCheckAllDTO {
    checked;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.boolean().required()),
    __metadata("design:type", Boolean)
], CartCheckAllDTO.prototype, "checked", void 0);
class CartClearDTO {
    deviceIds;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.string().max(32)).required()),
    __metadata("design:type", Array)
], CartClearDTO.prototype, "deviceIds", void 0);
class CartMergeDTO {
    items;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.array().items(validate_1.RuleType.object()).max(50).required()),
    __metadata("design:type", Array)
], CartMergeDTO.prototype, "items", void 0);
/** 小程序待租清单（需登录） */
let MpCartController = class MpCartController {
    ctx;
    mpCartService;
    async list() {
        const data = await this.mpCartService.list(this.ctx.user.userId);
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    async add(body) {
        const item = await this.mpCartService.add(this.ctx.user.userId, body.deviceId);
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async merge(body) {
        const data = await this.mpCartService.merge(this.ctx.user.userId, body.items || []);
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    async checkAll(body) {
        await this.mpCartService.setAllChecked(this.ctx.user.userId, !!body.checked);
        const data = await this.mpCartService.list(this.ctx.user.userId);
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
    async clear(body) {
        await this.mpCartService.clearByIds(this.ctx.user.userId, body.deviceIds || []);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
    async update(deviceId, body) {
        const item = await this.mpCartService.update(this.ctx.user.userId, deviceId, {
            qty: body.qty,
            checked: body.checked,
        });
        return (0, api_response_1.ok)(item, this.ctx.requestId);
    }
    async remove(deviceId) {
        await this.mpCartService.remove(this.ctx.user.userId, deviceId);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
};
exports.MpCartController = MpCartController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], MpCartController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mp_cart_service_1.MpCartService)
], MpCartController.prototype, "mpCartService", void 0);
__decorate([
    (0, core_1.Get)('/cart', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MpCartController.prototype, "list", null);
__decorate([
    (0, core_1.Post)('/cart', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CartAddDTO]),
    __metadata("design:returntype", Promise)
], MpCartController.prototype, "add", null);
__decorate([
    (0, core_1.Post)('/cart/merge', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CartMergeDTO]),
    __metadata("design:returntype", Promise)
], MpCartController.prototype, "merge", null);
__decorate([
    (0, core_1.Post)('/cart/check-all', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CartCheckAllDTO]),
    __metadata("design:returntype", Promise)
], MpCartController.prototype, "checkAll", null);
__decorate([
    (0, core_1.Post)('/cart/clear', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CartClearDTO]),
    __metadata("design:returntype", Promise)
], MpCartController.prototype, "clear", null);
__decorate([
    (0, core_1.Put)('/cart/:deviceId', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Param)('deviceId')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, CartUpdateDTO]),
    __metadata("design:returntype", Promise)
], MpCartController.prototype, "update", null);
__decorate([
    (0, core_1.Post)('/cart/:deviceId/remove', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Param)('deviceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], MpCartController.prototype, "remove", null);
exports.MpCartController = MpCartController = __decorate([
    (0, core_1.Controller)('/v1/mp')
], MpCartController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibXAtY2FydC5jb250cm9sbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbnRyb2xsZXIvbXAtY2FydC5jb250cm9sbGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQVF3QjtBQUV4QixpREFBb0Q7QUFDcEQseURBQTRDO0FBQzVDLG1FQUErRDtBQUMvRCxnRUFBMkQ7QUFFM0QsTUFBTSxVQUFVO0lBRWQsUUFBUSxDQUFTO0NBQ2xCO0FBREM7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQzs7NENBQzFCO0FBR25CLE1BQU0sYUFBYTtJQUVqQixHQUFHLENBQVU7SUFHYixPQUFPLENBQVc7Q0FDbkI7QUFKQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsR0FBRyxDQUFDLENBQUMsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsQ0FBQzs7MENBQ3RDO0FBR2I7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE9BQU8sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDOzs4Q0FDbEI7QUFHcEIsTUFBTSxlQUFlO0lBRW5CLE9BQU8sQ0FBVTtDQUNsQjtBQURDO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxPQUFPLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQzs7Z0RBQ25CO0FBR25CLE1BQU0sWUFBWTtJQUVoQixTQUFTLENBQVc7Q0FDckI7QUFEQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsS0FBSyxFQUFFLENBQUMsS0FBSyxDQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxDQUFDLENBQUMsUUFBUSxFQUFFLENBQUM7OytDQUMvQztBQUd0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