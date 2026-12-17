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
exports.SettingController = void 0;
const core_1 = require("@midwayjs/core");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const setting_service_1 = require("../service/setting.service");
let SettingController = class SettingController {
    ctx;
    settingService;
    async getSite() {
        return (0, api_response_1.ok)(await this.settingService.get('site_config'), this.ctx.requestId);
    }
    async saveSite(body) {
        let current = {};
        try {
            current = (await this.settingService.get('site_config')) || {};
        }
        catch {
            current = {};
        }
        const next = { ...current, ...(body || {}) };
        return (0, api_response_1.ok)(await this.settingService.save('site_config', next), this.ctx.requestId);
    }
    async getHome() {
        return (0, api_response_1.ok)(await this.settingService.get('home_config'), this.ctx.requestId);
    }
    async saveHome(body) {
        return (0, api_response_1.ok)(await this.settingService.save('home_config', body || {}), this.ctx.requestId);
    }
    async getAdSlots() {
        return (0, api_response_1.ok)(await this.settingService.getAdSlots(), this.ctx.requestId);
    }
    async saveAdSlots(body) {
        return (0, api_response_1.ok)(await this.settingService.saveAdSlots(body || {}), this.ctx.requestId);
    }
    async getArticleCategories() {
        return (0, api_response_1.ok)(await this.settingService.getArticleCategories(), this.ctx.requestId);
    }
    async saveArticleCategories(body) {
        return (0, api_response_1.ok)(await this.settingService.saveArticleCategories(body || {}), this.ctx.requestId);
    }
    async getMonthlyVolumeOptions() {
        return (0, api_response_1.ok)(await this.settingService.getMonthlyVolumeOptions(), this.ctx.requestId);
    }
    async saveMonthlyVolumeOptions(body) {
        return (0, api_response_1.ok)(await this.settingService.saveMonthlyVolumeOptions(body || {}), this.ctx.requestId);
    }
};
exports.SettingController = SettingController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], SettingController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", setting_service_1.SettingService)
], SettingController.prototype, "settingService", void 0);
__decorate([
    (0, core_1.Get)('/site'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SettingController.prototype, "getSite", null);
__decorate([
    (0, core_1.Put)('/site'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SettingController.prototype, "saveSite", null);
__decorate([
    (0, core_1.Get)('/home'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SettingController.prototype, "getHome", null);
__decorate([
    (0, core_1.Put)('/home'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SettingController.prototype, "saveHome", null);
__decorate([
    (0, core_1.Get)('/ad-slots'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SettingController.prototype, "getAdSlots", null);
__decorate([
    (0, core_1.Put)('/ad-slots'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SettingController.prototype, "saveAdSlots", null);
__decorate([
    (0, core_1.Get)('/article-categories'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SettingController.prototype, "getArticleCategories", null);
__decorate([
    (0, core_1.Put)('/article-categories'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SettingController.prototype, "saveArticleCategories", null);
__decorate([
    (0, core_1.Get)('/monthly-volume-options'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SettingController.prototype, "getMonthlyVolumeOptions", null);
__decorate([
    (0, core_1.Put)('/monthly-volume-options'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SettingController.prototype, "saveMonthlyVolumeOptions", null);
exports.SettingController = SettingController = __decorate([
    (0, core_1.Controller)('/v1/admin/settings', { middleware: [auth_middleware_1.AuthMiddleware] })
], SettingController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2V0dGluZy5jb250cm9sbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbnRyb2xsZXIvc2V0dGluZy5jb250cm9sbGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7OztBQUFBLHlDQUFvRTtBQUVwRSx5REFBNEM7QUFDNUMsbUVBQStEO0FBQy9ELGdFQUE0RDtBQUdyRCxJQUFNLGlCQUFpQixHQUF2QixNQUFNLGlCQUFpQjtJQUU1QixHQUFHLENBQVU7SUFHYixjQUFjLENBQWlCO0lBR3pCLEFBQU4sS0FBSyxDQUFDLE9BQU87UUFDWCxPQUFPLElBQUEsaUJBQUUsRUFBQyxNQUFNLElBQUksQ0FBQyxjQUFjLENBQUMsR0FBRyxDQUFDLGFBQWEsQ0FBQyxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsU0FBUyxDQUFDLENBQUM7SUFDOUUsQ0FBQztJQUdLLEFBQU4sS0FBSyxDQUFDLFFBQVEsQ0FBUyxJQUF5QjtRQUM5QyxJQUFJLE9BQU8sR0FBd0IsRUFBRSxDQUFDO1FBQ3RDLElBQUksQ0FBQztZQUNILE9BQU8sR0FBRyxDQUFDLE1BQU0sSUFBSSxDQUFDLGNBQWMsQ0FBQyxHQUFHLENBQUMsYUFBYSxDQUFDLENBQUMsSUFBSSxFQUFFLENBQUM7UUFDakUsQ0FBQztRQUFDLE1BQU0sQ0FBQztZQUNQLE9BQU8sR0FBRyxFQUFFLENBQUM7UUFDZixDQUFDO1FBQ0QsTUFBTSxJQUFJLEdBQUcsRUFBRSxHQUFHLE9BQU8sRUFBRSxHQUFHLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQyxFQUFFLENBQUM7UUFDN0MsT0FBTyxJQUFBLGlCQUFFLEVBQUMsTUFBTSxJQUFJLENBQUMsY0FBYyxDQUFDLElBQUksQ0FBQyxhQUFhLEVBQUUsSUFBSSxDQUFDLEVBQUUsSUFBSSxDQUFDLEdBQUcsQ0FBQyxTQUFTLENBQUMsQ0FBQztJQUNyRixDQUFDO0lBR0ssQUFBTixLQUFLLENBQUMsT0FBTztRQUNYLE9BQU8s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