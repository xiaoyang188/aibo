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
exports.AdminAuthController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const admin_auth_service_1 = require("../service/admin-auth.service");
const auth_middleware_1 = require("../middleware/auth.middleware");
class SmsLoginDTO {
    phone;
    code;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/)),
    __metadata("design:type", String)
], SmsLoginDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required()),
    __metadata("design:type", String)
], SmsLoginDTO.prototype, "code", void 0);
class PasswordLoginDTO {
    phone;
    password;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/)),
    __metadata("design:type", String)
], PasswordLoginDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required()),
    __metadata("design:type", String)
], PasswordLoginDTO.prototype, "password", void 0);
class LogoutDTO {
    refreshToken;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('')),
    __metadata("design:type", String)
], LogoutDTO.prototype, "refreshToken", void 0);
class ResetPasswordDTO {
    phone;
    code;
    password;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/)),
    __metadata("design:type", String)
], ResetPasswordDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required()),
    __metadata("design:type", String)
], ResetPasswordDTO.prototype, "code", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().min(6).max(64).required()),
    __metadata("design:type", String)
], ResetPasswordDTO.prototype, "password", void 0);
let AdminAuthController = class AdminAuthController {
    ctx;
    adminAuthService;
    async smsLogin(body) {
        const result = await this.adminAuthService.smsLogin({
            phone: body.phone,
            code: body.code,
            ip: this.ctx.ip,
        });
        return (0, api_response_1.ok)({
            ...result.tokens,
            user: result.user,
        }, this.ctx.requestId);
    }
    async passwordLogin(body) {
        const result = await this.adminAuthService.passwordLogin({
            phone: body.phone,
            password: body.password,
            ip: this.ctx.ip,
        });
        return (0, api_response_1.ok)({
            ...result.tokens,
            user: result.user,
        }, this.ctx.requestId);
    }
    async resetPassword(body) {
        const result = await this.adminAuthService.resetPasswordBySms({
            phone: body.phone,
            code: body.code,
            password: body.password,
            ip: this.ctx.ip,
        });
        return (0, api_response_1.ok)(result, this.ctx.requestId);
    }
    async me() {
        const user = await this.adminAuthService.me(this.ctx.user.userId);
        return (0, api_response_1.ok)(user, this.ctx.requestId);
    }
    async logout(body) {
        await this.adminAuthService.logout(body?.refreshToken);
        return (0, api_response_1.ok)({}, this.ctx.requestId);
    }
};
exports.AdminAuthController = AdminAuthController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], AdminAuthController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", admin_auth_service_1.AdminAuthService)
], AdminAuthController.prototype, "adminAuthService", void 0);
__decorate([
    (0, core_1.Post)('/sms-login'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SmsLoginDTO]),
    __metadata("design:returntype", Promise)
], AdminAuthController.prototype, "smsLogin", null);
__decorate([
    (0, core_1.Post)('/password-login'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PasswordLoginDTO]),
    __metadata("design:returntype", Promise)
], AdminAuthController.prototype, "passwordLogin", null);
__decorate([
    (0, core_1.Post)('/reset-password'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ResetPasswordDTO]),
    __metadata("design:returntype", Promise)
], AdminAuthController.prototype, "resetPassword", null);
__decorate([
    (0, core_1.Get)('/me', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminAuthController.prototype, "me", null);
__decorate([
    (0, core_1.Post)('/logout', { middleware: [auth_middleware_1.AuthMiddleware] }),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [LogoutDTO]),
    __metadata("design:returntype", Promise)
], AdminAuthController.prototype, "logout", null);
exports.AdminAuthController = AdminAuthController = __decorate([
    (0, core_1.Controller)('/v1/admin/auth')
], AdminAuthController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYWRtaW4tYXV0aC5jb250cm9sbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbnRyb2xsZXIvYWRtaW4tYXV0aC5jb250cm9sbGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQUFxRTtBQUVyRSxpREFBb0Q7QUFDcEQseURBQTRDO0FBQzVDLHNFQUFpRTtBQUNqRSxtRUFBK0Q7QUFFL0QsTUFBTSxXQUFXO0lBRWYsS0FBSyxDQUFTO0lBR2QsSUFBSSxDQUFTO0NBQ2Q7QUFKQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxlQUFlLENBQUMsQ0FBQzs7MENBQ3REO0FBR2Q7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDOzt5Q0FDdEI7QUFHZixNQUFNLGdCQUFnQjtJQUVwQixLQUFLLENBQVM7SUFHZCxRQUFRLENBQVM7Q0FDbEI7QUFKQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxlQUFlLENBQUMsQ0FBQzs7K0NBQ3REO0FBR2Q7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDOztrREFDbEI7QUFHbkIsTUFBTSxTQUFTO0lBRWIsWUFBWSxDQUFVO0NBQ3ZCO0FBREM7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEtBQUssQ0FBQyxFQUFFLENBQUMsQ0FBQzs7K0NBQ3ZCO0FBR3hCLE1BQU0sZ0JBQWdCO0lBRXBCLEtBQUssQ0FBUztJQUdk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