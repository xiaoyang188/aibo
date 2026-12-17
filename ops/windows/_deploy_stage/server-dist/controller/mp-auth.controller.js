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
exports.MpAuthController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const mp_auth_service_1 = require("../service/mp-auth.service");
const auth_middleware_1 = require("../middleware/auth.middleware");
class WxLoginDTO {
    code;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required()),
    __metadata("design:type", String)
], WxLoginDTO.prototype, "code", void 0);
class BindPhoneDTO {
    wxSessionId;
    phone;
    phoneCode;
    encryptedData;
    iv;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required()),
    __metadata("design:type", String)
], BindPhoneDTO.prototype, "wxSessionId", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('').max(11)),
    __metadata("design:type", String)
], BindPhoneDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('')),
    __metadata("design:type", String)
], BindPhoneDTO.prototype, "phoneCode", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('')),
    __metadata("design:type", String)
], BindPhoneDTO.prototype, "encryptedData", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('')),
    __metadata("design:type", String)
], BindPhoneDTO.prototype, "iv", void 0);
class UpdateProfileDTO {
    nickname;
    avatarKey;
    gender;
    birthday;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().max(32)),
    __metadata("design:type", String)
], UpdateProfileDTO.prototype, "nickname", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('')),
    __metadata("design:type", String)
], UpdateProfileDTO.prototype, "avatarKey", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().optional().valid(0, 1, 2)),
    __metadata("design:type", Number)
], UpdateProfileDTO.prototype, "gender", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null)),
    __metadata("design:type", String)
], UpdateProfileDTO.prototype, "birthday", void 0);
let MpAuthController = class MpAuthController {
    ctx;
    mpAuthService;
    async wxLogin(body) {
        const result = await this.mpAuthService.wxLogin(body.code);
        return (0, api_response_1.ok)(result, this.ctx.requestId);
    }
    async bindPhone(body) {
        const result = await this.mpAuthService.bindPhone(body);
        return (0, api_response_1.ok)({
            ...result.tokens,
            user: result.user,
        }, this.ctx.requestId);
    }
    async profile() {
        const user = await this.mpAuthService.profile(this.ctx.user.userId);
        return (0, api_response_1.ok)(user, this.ctx.requestId);
    }
    async updateProfile(body) {
        const user = await this.mpAuthService.updateProfile(this.ctx.user.userId, body);
        return (0, api_response_1.ok)(user, this.ctx.requestId);
    }
};
exports.MpAuthController = MpAuthController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], MpAuthController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mp_auth_service_1.MpAuthService)
], MpAuthController.prototype, "mpAuthService", void 0);
__decorate([
    (0, core_1.Post)('/auth/wx-login'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [WxLoginDTO]),
    __metadata("design:returntype", Promise)
], MpAuthController.prototype, "wxLogin", null);
__decorate([
    (0, core_1.Post)('/auth/bind-phone'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [BindPhoneDTO]),
    __metadata("design:returntype", Promise)
], MpAuthController.prototype, "bindPhone", null);
__decorate([
    (0, core_1.Get)('/user/profile', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MpAuthController.prototype, "profile", null);
__decorate([
    (0, core_1.Patch)('/user/profile', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [UpdateProfileDTO]),
    __metadata("design:returntype", Promise)
], MpAuthController.prototype, "updateProfile", null);
exports.MpAuthController = MpAuthController = __decorate([
    (0, core_1.Controller)('/v1/mp')
], MpAuthController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibXAtYXV0aC5jb250cm9sbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbnRyb2xsZXIvbXAtYXV0aC5jb250cm9sbGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQUE0RTtBQUU1RSxpREFBb0Q7QUFDcEQseURBQTRDO0FBQzVDLGdFQUEyRDtBQUMzRCxtRUFBK0Q7QUFFL0QsTUFBTSxVQUFVO0lBRWQsSUFBSSxDQUFTO0NBQ2Q7QUFEQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUM7O3dDQUN0QjtBQUdmLE1BQU0sWUFBWTtJQUVoQixXQUFXLENBQVM7SUFHcEIsS0FBSyxDQUFVO0lBR2YsU0FBUyxDQUFVO0lBR25CLGFBQWEsQ0FBVTtJQUd2QixFQUFFLENBQVU7Q0FDYjtBQWJDO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQzs7aURBQ2Y7QUFHcEI7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEtBQUssQ0FBQyxFQUFFLENBQUMsQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7OzJDQUN0QztBQUdmO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxLQUFLLENBQUMsRUFBRSxDQUFDLENBQUM7OytDQUMxQjtBQUduQjtJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsS0FBSyxDQUFDLEVBQUUsQ0FBQyxDQUFDOzttREFDdEI7QUFHdkI7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEtBQUssQ0FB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