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
exports.WebController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const web_public_service_1 = require("../service/web-public.service");
class CoopLeadDTO {
    contactName;
    phone;
    city;
    monthlyVolume;
    industryNeed;
    captchaToken;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], CoopLeadDTO.prototype, "contactName", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(11).pattern(/^1[3-9]\d{9}$/)),
    __metadata("design:type", String)
], CoopLeadDTO.prototype, "phone", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], CoopLeadDTO.prototype, "city", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], CoopLeadDTO.prototype, "monthlyVolume", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(2000)),
    __metadata("design:type", String)
], CoopLeadDTO.prototype, "industryNeed", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required()),
    __metadata("design:type", String)
], CoopLeadDTO.prototype, "captchaToken", void 0);
/** 官网公开接口：无需登录 */
let WebController = class WebController {
    ctx;
    webPublicService;
    async siteConfig() {
        return (0, api_response_1.ok)(await this.webPublicService.getSiteConfig(), this.ctx.requestId);
    }
    async monthlyVolumeOptions() {
        return (0, api_response_1.ok)(await this.webPublicService.getMonthlyVolumeOptions(), this.ctx.requestId);
    }
    async home() {
        return (0, api_response_1.ok)(await this.webPublicService.getHomeConfig(), this.ctx.requestId);
    }
    async ads(slot) {
        return (0, api_response_1.ok)({ list: await this.webPublicService.listAds(slot) }, this.ctx.requestId);
    }
    async solutionCategories() {
        return (0, api_response_1.ok)({ list: await this.webPublicService.listSolutionCategories() }, this.ctx.requestId);
    }
    async solutions(categoryId, keyword, page, pageSize) {
        return (0, api_response_1.ok)(await this.webPublicService.listSolutions({
            categoryId,
            keyword,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        }), this.ctx.requestId);
    }
    async solutionDetail(id) {
        return (0, api_response_1.ok)(await this.webPublicService.getSolution(id), this.ctx.requestId);
    }
    async articles(category, page, pageSize) {
        return (0, api_response_1.ok)(await this.webPublicService.listArticles({
            category,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        }), this.ctx.requestId);
    }
    async articleDetail(id) {
        return (0, api_response_1.ok)(await this.webPublicService.getArticle(id), this.ctx.requestId);
    }
    async pageByPath(path) {
        return (0, api_response_1.ok)(await this.webPublicService.getPageByPath(path || ''), this.ctx.requestId);
    }
    async captchaChallenge() {
        return (0, api_response_1.ok)(await this.webPublicService.createCaptchaChallenge(), this.ctx.requestId);
    }
    async captchaVerify(body) {
        return (0, api_response_1.ok)(await this.webPublicService.verifyCaptchaChallenge(String(body?.challengeId || ''), String(body?.answer || '')), this.ctx.requestId);
    }
    async submitCoop(body) {
        const data = await this.webPublicService.submitCoopLead({
            ...body,
            ip: this.ctx.ip,
        });
        return (0, api_response_1.ok)(data, this.ctx.requestId);
    }
};
exports.WebController = WebController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], WebController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", web_public_service_1.WebPublicService)
], WebController.prototype, "webPublicService", void 0);
__decorate([
    (0, core_1.Get)('/site-config'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WebController.prototype, "siteConfig", null);
__decorate([
    (0, core_1.Get)('/monthly-volume-options'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WebController.prototype, "monthlyVolumeOptions", null);
__decorate([
    (0, core_1.Get)('/home'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WebController.prototype, "home", null);
__decorate([
    (0, core_1.Get)('/ads'),
    __param(0, (0, core_1.Query)('slot')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], WebController.prototype, "ads", null);
__decorate([
    (0, core_1.Get)('/solution-categories'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WebController.prototype, "solutionCategories", null);
__decorate([
    (0, core_1.Get)('/solutions'),
    __param(0, (0, core_1.Query)('categoryId')),
    __param(1, (0, core_1.Query)('keyword')),
    __param(2, (0, core_1.Query)('page')),
    __param(3, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], WebController.prototype, "solutions", null);
__decorate([
    (0, core_1.Get)('/solutions/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], WebController.prototype, "solutionDetail", null);
__decorate([
    (0, core_1.Get)('/articles'),
    __param(0, (0, core_1.Query)('category')),
    __param(1, (0, core_1.Query)('page')),
    __param(2, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], WebController.prototype, "articles", null);
__decorate([
    (0, core_1.Get)('/articles/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], WebController.prototype, "articleDetail", null);
__decorate([
    (0, core_1.Get)('/pages'),
    __param(0, (0, core_1.Query)('path')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], WebController.prototype, "pageByPath", null);
__decorate([
    (0, core_1.Post)('/captcha/challenge'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WebController.prototype, "captchaChallenge", null);
__decorate([
    (0, core_1.Post)('/captcha/verify'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], WebController.prototype, "captchaVerify", null);
__decorate([
    (0, core_1.Post)('/coop-leads'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CoopLeadDTO]),
    __metadata("design:returntype", Promise)
], WebController.prototype, "submitCoop", null);
exports.WebController = WebController = __decorate([
    (0, core_1.Controller)('/v1/web')
], WebController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2ViLmNvbnRyb2xsZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29udHJvbGxlci93ZWIuY29udHJvbGxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5Q0FRd0I7QUFFeEIsaURBQW9EO0FBQ3BELHlEQUE0QztBQUM1QyxzRUFBaUU7QUFFakUsTUFBTSxXQUFXO0lBRWYsV0FBVyxDQUFTO0lBR3BCLEtBQUssQ0FBUztJQUdkLElBQUksQ0FBUztJQUdiLGFBQWEsQ0FBUztJQUd0QixZQUFZLENBQVU7SUFHdEIsWUFBWSxDQUFTO0NBQ3RCO0FBaEJDO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7O2dEQUN2QjtBQUdwQjtJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUMsR0FBRyxDQUFDLEVBQUUsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxlQUFlLENBQUMsQ0FBQzs7MENBQ3REO0FBR2Q7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQzs7eUNBQzlCO0FBR2I7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsQ0FBQzs7a0RBQ3JCO0FBR3RCO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxLQUFLLENBQUMsRUFBRSxFQUFFLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxJQUFJLENBQUMsQ0FBQzs7aURBQ3ZDO0FBR3RCO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJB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