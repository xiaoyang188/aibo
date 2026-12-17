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
exports.CmsController = void 0;
const core_1 = require("@midwayjs/core");
const validate_1 = require("@midwayjs/validate");
const api_response_1 = require("../common/api-response");
const auth_middleware_1 = require("../middleware/auth.middleware");
const cms_service_1 = require("../service/cms.service");
const field_limits_1 = require("../common/field-limits");
class StatusDTO {
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).required()),
    __metadata("design:type", Number)
], StatusDTO.prototype, "status", void 0);
class SortDTO {
    sort;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().integer().required()),
    __metadata("design:type", Number)
], SortDTO.prototype, "sort", void 0);
class CategorySaveDTO {
    name;
    sort;
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(field_limits_1.FieldLimit.name)),
    __metadata("design:type", String)
], CategorySaveDTO.prototype, "name", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().optional()),
    __metadata("design:type", Number)
], CategorySaveDTO.prototype, "sort", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], CategorySaveDTO.prototype, "status", void 0);
class SolutionSaveDTO {
    title;
    categoryId;
    summary;
    content;
    coverUrl;
    coverKey;
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(field_limits_1.FieldLimit.title)),
    __metadata("design:type", String)
], SolutionSaveDTO.prototype, "title", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(32)),
    __metadata("design:type", String)
], SolutionSaveDTO.prototype, "categoryId", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.summary)),
    __metadata("design:type", String)
], SolutionSaveDTO.prototype, "summary", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.richText)),
    __metadata("design:type", String)
], SolutionSaveDTO.prototype, "content", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.url)),
    __metadata("design:type", String)
], SolutionSaveDTO.prototype, "coverUrl", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(255)),
    __metadata("design:type", String)
], SolutionSaveDTO.prototype, "coverKey", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], SolutionSaveDTO.prototype, "status", void 0);
class AdSaveDTO {
    title;
    slot;
    imageUrl;
    imageKey;
    linkUrl;
    videoUrl;
    videoKey;
    startAt;
    endAt;
    status;
    sort;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(field_limits_1.FieldLimit.title)),
    __metadata("design:type", String)
], AdSaveDTO.prototype, "title", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(64)),
    __metadata("design:type", String)
], AdSaveDTO.prototype, "slot", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.url)),
    __metadata("design:type", String)
], AdSaveDTO.prototype, "imageUrl", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(255)),
    __metadata("design:type", String)
], AdSaveDTO.prototype, "imageKey", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.url)),
    __metadata("design:type", String)
], AdSaveDTO.prototype, "linkUrl", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(1024)),
    __metadata("design:type", String)
], AdSaveDTO.prototype, "videoUrl", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(255)),
    __metadata("design:type", String)
], AdSaveDTO.prototype, "videoKey", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null)),
    __metadata("design:type", String)
], AdSaveDTO.prototype, "startAt", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null)),
    __metadata("design:type", String)
], AdSaveDTO.prototype, "endAt", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], AdSaveDTO.prototype, "status", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().optional()),
    __metadata("design:type", Number)
], AdSaveDTO.prototype, "sort", void 0);
class ArticleSaveDTO {
    title;
    category;
    content;
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(field_limits_1.FieldLimit.title)),
    __metadata("design:type", String)
], ArticleSaveDTO.prototype, "title", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().max(64)),
    __metadata("design:type", String)
], ArticleSaveDTO.prototype, "category", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.richText)),
    __metadata("design:type", String)
], ArticleSaveDTO.prototype, "content", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], ArticleSaveDTO.prototype, "status", void 0);
class PageSaveDTO {
    title;
    path;
    content;
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(field_limits_1.FieldLimit.title)),
    __metadata("design:type", String)
], PageSaveDTO.prototype, "title", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(field_limits_1.FieldLimit.path)),
    __metadata("design:type", String)
], PageSaveDTO.prototype, "path", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.richText)),
    __metadata("design:type", String)
], PageSaveDTO.prototype, "content", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.number().valid(0, 1).optional()),
    __metadata("design:type", Number)
], PageSaveDTO.prototype, "status", void 0);
class MessageSaveDTO {
    title;
    audience;
    category;
    content;
    status;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().required().max(field_limits_1.FieldLimit.title)),
    __metadata("design:type", String)
], MessageSaveDTO.prototype, "title", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(64)),
    __metadata("design:type", String)
], MessageSaveDTO.prototype, "audience", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(32)),
    __metadata("design:type", String)
], MessageSaveDTO.prototype, "category", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.richText)),
    __metadata("design:type", String)
], MessageSaveDTO.prototype, "content", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().valid('draft', 'sent')),
    __metadata("design:type", String)
], MessageSaveDTO.prototype, "status", void 0);
class FeedbackHandleDTO {
    status;
    replyNote;
}
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().valid('pending', 'done')),
    __metadata("design:type", String)
], FeedbackHandleDTO.prototype, "status", void 0);
__decorate([
    (0, validate_1.Rule)(validate_1.RuleType.string().optional().allow('', null).max(field_limits_1.FieldLimit.note)),
    __metadata("design:type", String)
], FeedbackHandleDTO.prototype, "replyNote", void 0);
let CmsController = class CmsController {
    ctx;
    cmsService;
    // 行业分类
    async listSolutionCategories() {
        return (0, api_response_1.ok)({ list: await this.cmsService.listSolutionCategories() }, this.ctx.requestId);
    }
    async getSolutionCategory(id) {
        return (0, api_response_1.ok)(await this.cmsService.getSolutionCategory(id), this.ctx.requestId);
    }
    async createSolutionCategory(body) {
        return (0, api_response_1.ok)(await this.cmsService.saveSolutionCategory(null, body || {}), this.ctx.requestId);
    }
    async updateSolutionCategory(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.saveSolutionCategory(id, body || {}), this.ctx.requestId);
    }
    async setSolutionCategoryStatus(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.setSolutionCategoryStatus(id, body.status), this.ctx.requestId);
    }
    async setSolutionCategorySort(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.setSolutionCategorySort(id, body.sort), this.ctx.requestId);
    }
    async deleteSolutionCategory(id) {
        await this.cmsService.deleteSolutionCategory(id);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
    // 方案
    async listSolutions(categoryId, status, keyword, page, pageSize) {
        return (0, api_response_1.ok)(await this.cmsService.listSolutions({
            categoryId,
            status: status === '0' || status === '1' ? Number(status) : undefined,
            keyword,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        }), this.ctx.requestId);
    }
    async getSolution(id) {
        return (0, api_response_1.ok)(await this.cmsService.getSolution(id), this.ctx.requestId);
    }
    async createSolution(body) {
        return (0, api_response_1.ok)(await this.cmsService.saveSolution(null, body || {}), this.ctx.requestId);
    }
    async updateSolution(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.saveSolution(id, body || {}), this.ctx.requestId);
    }
    async setSolutionStatus(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.setSolutionStatus(id, body.status), this.ctx.requestId);
    }
    async deleteSolution(id) {
        await this.cmsService.deleteSolution(id);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
    // 广告
    async listAds(slot, channel, status, keyword, page, pageSize) {
        return (0, api_response_1.ok)(await this.cmsService.listAds({
            slot,
            channel: channel === 'web' || channel === 'mp' ? channel : undefined,
            status: status === '0' || status === '1' ? Number(status) : undefined,
            keyword,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        }), this.ctx.requestId);
    }
    async getAd(id) {
        return (0, api_response_1.ok)(await this.cmsService.getAd(id), this.ctx.requestId);
    }
    async createAd(body) {
        return (0, api_response_1.ok)(await this.cmsService.saveAd(null, body || {}), this.ctx.requestId);
    }
    async updateAd(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.saveAd(id, body || {}), this.ctx.requestId);
    }
    async setAdStatus(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.setAdStatus(id, body.status), this.ctx.requestId);
    }
    async setAdSort(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.setAdSort(id, body.sort), this.ctx.requestId);
    }
    async deleteAd(id) {
        await this.cmsService.deleteAd(id);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
    // 文章
    async listArticles(category, status, keyword, page, pageSize) {
        return (0, api_response_1.ok)(await this.cmsService.listArticles({
            category,
            status: status === '0' || status === '1' ? Number(status) : undefined,
            keyword,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        }), this.ctx.requestId);
    }
    async getArticle(id) {
        return (0, api_response_1.ok)(await this.cmsService.getArticle(id), this.ctx.requestId);
    }
    async createArticle(body) {
        return (0, api_response_1.ok)(await this.cmsService.saveArticle(null, body || {}), this.ctx.requestId);
    }
    async updateArticle(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.saveArticle(id, body || {}), this.ctx.requestId);
    }
    async setArticleStatus(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.setArticleStatus(id, body.status), this.ctx.requestId);
    }
    async deleteArticle(id) {
        await this.cmsService.deleteArticle(id);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
    // 单页
    async listPages(status, keyword, page, pageSize) {
        return (0, api_response_1.ok)(await this.cmsService.listPages({
            status: status === '0' || status === '1' ? Number(status) : undefined,
            keyword,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        }), this.ctx.requestId);
    }
    async getPage(id) {
        return (0, api_response_1.ok)(await this.cmsService.getPage(id), this.ctx.requestId);
    }
    async createPage(body) {
        return (0, api_response_1.ok)(await this.cmsService.savePage(null, body || {}), this.ctx.requestId);
    }
    async updatePage(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.savePage(id, body || {}), this.ctx.requestId);
    }
    async setPageStatus(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.setPageStatus(id, body.status), this.ctx.requestId);
    }
    async deletePage(id) {
        await this.cmsService.deletePage(id);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
    // 站内信
    async listMessages(status, keyword, page, pageSize) {
        return (0, api_response_1.ok)(await this.cmsService.listMessages({
            status,
            keyword,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        }), this.ctx.requestId);
    }
    async getMessage(id) {
        return (0, api_response_1.ok)(await this.cmsService.getMessage(id), this.ctx.requestId);
    }
    async createMessage(body) {
        return (0, api_response_1.ok)(await this.cmsService.saveMessage(null, body || {}), this.ctx.requestId);
    }
    async updateMessage(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.saveMessage(id, body || {}), this.ctx.requestId);
    }
    async sendMessage(id) {
        return (0, api_response_1.ok)(await this.cmsService.sendMessage(id), this.ctx.requestId);
    }
    async deleteMessage(id) {
        await this.cmsService.deleteMessage(id);
        return (0, api_response_1.ok)({ ok: true }, this.ctx.requestId);
    }
    // 反馈
    async listFeedback(status, keyword, page, pageSize) {
        return (0, api_response_1.ok)(await this.cmsService.listFeedback({
            status,
            keyword,
            page: page ? Number(page) : 1,
            pageSize: pageSize ? Number(pageSize) : 20,
        }), this.ctx.requestId);
    }
    async handleFeedback(id, body) {
        return (0, api_response_1.ok)(await this.cmsService.handleFeedback(id, body || {}), this.ctx.requestId);
    }
};
exports.CmsController = CmsController;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", Object)
], CmsController.prototype, "ctx", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", cms_service_1.CmsService)
], CmsController.prototype, "cmsService", void 0);
__decorate([
    (0, core_1.Get)('/solution-categories'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "listSolutionCategories", null);
__decorate([
    (0, core_1.Get)('/solution-categories/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "getSolutionCategory", null);
__decorate([
    (0, core_1.Post)('/solution-categories'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CategorySaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "createSolutionCategory", null);
__decorate([
    (0, core_1.Put)('/solution-categories/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, CategorySaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "updateSolutionCategory", null);
__decorate([
    (0, core_1.Post)('/solution-categories/:id/status'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, StatusDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "setSolutionCategoryStatus", null);
__decorate([
    (0, core_1.Post)('/solution-categories/:id/sort'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, SortDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "setSolutionCategorySort", null);
__decorate([
    (0, core_1.Del)('/solution-categories/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "deleteSolutionCategory", null);
__decorate([
    (0, core_1.Get)('/solutions'),
    __param(0, (0, core_1.Query)('categoryId')),
    __param(1, (0, core_1.Query)('status')),
    __param(2, (0, core_1.Query)('keyword')),
    __param(3, (0, core_1.Query)('page')),
    __param(4, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "listSolutions", null);
__decorate([
    (0, core_1.Get)('/solutions/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "getSolution", null);
__decorate([
    (0, core_1.Post)('/solutions'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SolutionSaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "createSolution", null);
__decorate([
    (0, core_1.Put)('/solutions/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, SolutionSaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "updateSolution", null);
__decorate([
    (0, core_1.Post)('/solutions/:id/status'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, StatusDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "setSolutionStatus", null);
__decorate([
    (0, core_1.Del)('/solutions/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "deleteSolution", null);
__decorate([
    (0, core_1.Get)('/ads'),
    __param(0, (0, core_1.Query)('slot')),
    __param(1, (0, core_1.Query)('channel')),
    __param(2, (0, core_1.Query)('status')),
    __param(3, (0, core_1.Query)('keyword')),
    __param(4, (0, core_1.Query)('page')),
    __param(5, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "listAds", null);
__decorate([
    (0, core_1.Get)('/ads/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "getAd", null);
__decorate([
    (0, core_1.Post)('/ads'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [AdSaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "createAd", null);
__decorate([
    (0, core_1.Put)('/ads/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, AdSaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "updateAd", null);
__decorate([
    (0, core_1.Post)('/ads/:id/status'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, StatusDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "setAdStatus", null);
__decorate([
    (0, core_1.Post)('/ads/:id/sort'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, SortDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "setAdSort", null);
__decorate([
    (0, core_1.Del)('/ads/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "deleteAd", null);
__decorate([
    (0, core_1.Get)('/articles'),
    __param(0, (0, core_1.Query)('category')),
    __param(1, (0, core_1.Query)('status')),
    __param(2, (0, core_1.Query)('keyword')),
    __param(3, (0, core_1.Query)('page')),
    __param(4, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "listArticles", null);
__decorate([
    (0, core_1.Get)('/articles/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "getArticle", null);
__decorate([
    (0, core_1.Post)('/articles'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ArticleSaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "createArticle", null);
__decorate([
    (0, core_1.Put)('/articles/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ArticleSaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "updateArticle", null);
__decorate([
    (0, core_1.Post)('/articles/:id/status'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, StatusDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "setArticleStatus", null);
__decorate([
    (0, core_1.Del)('/articles/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "deleteArticle", null);
__decorate([
    (0, core_1.Get)('/pages'),
    __param(0, (0, core_1.Query)('status')),
    __param(1, (0, core_1.Query)('keyword')),
    __param(2, (0, core_1.Query)('page')),
    __param(3, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "listPages", null);
__decorate([
    (0, core_1.Get)('/pages/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "getPage", null);
__decorate([
    (0, core_1.Post)('/pages'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PageSaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "createPage", null);
__decorate([
    (0, core_1.Put)('/pages/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, PageSaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "updatePage", null);
__decorate([
    (0, core_1.Post)('/pages/:id/status'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, StatusDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "setPageStatus", null);
__decorate([
    (0, core_1.Del)('/pages/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "deletePage", null);
__decorate([
    (0, core_1.Get)('/messages'),
    __param(0, (0, core_1.Query)('status')),
    __param(1, (0, core_1.Query)('keyword')),
    __param(2, (0, core_1.Query)('page')),
    __param(3, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "listMessages", null);
__decorate([
    (0, core_1.Get)('/messages/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "getMessage", null);
__decorate([
    (0, core_1.Post)('/messages'),
    __param(0, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [MessageSaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "createMessage", null);
__decorate([
    (0, core_1.Put)('/messages/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, MessageSaveDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "updateMessage", null);
__decorate([
    (0, core_1.Post)('/messages/:id/send'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "sendMessage", null);
__decorate([
    (0, core_1.Del)('/messages/:id'),
    __param(0, (0, core_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "deleteMessage", null);
__decorate([
    (0, core_1.Get)('/feedback'),
    __param(0, (0, core_1.Query)('status')),
    __param(1, (0, core_1.Query)('keyword')),
    __param(2, (0, core_1.Query)('page')),
    __param(3, (0, core_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "listFeedback", null);
__decorate([
    (0, core_1.Put)('/feedback/:id'),
    __param(0, (0, core_1.Param)('id')),
    __param(1, (0, core_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, FeedbackHandleDTO]),
    __metadata("design:returntype", Promise)
], CmsController.prototype, "handleFeedback", null);
exports.CmsController = CmsController = __decorate([
    (0, core_1.Controller)('/v1/admin/cms', { middleware: [auth_middleware_1.AuthMiddleware] })
], CmsController);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY21zLmNvbnRyb2xsZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvY29udHJvbGxlci9jbXMuY29udHJvbGxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBQSx5Q0FVd0I7QUFFeEIsaURBQW9EO0FBQ3BELHlEQUE0QztBQUM1QyxtRUFBK0Q7QUFDL0Qsd0RBQW9EO0FBQ3BELHlEQUFvRDtBQUVwRCxNQUFNLFNBQVM7SUFFYixNQUFNLENBQVM7Q0FDaEI7QUFEQztJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsS0FBSyxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQyxRQUFRLEVBQUUsQ0FBQzs7eUNBQ2hDO0FBR2pCLE1BQU0sT0FBTztJQUVYLElBQUksQ0FBUztDQUNkO0FBREM7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLE9BQU8sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDOztxQ0FDaEM7QUFHZixNQUFNLGVBQWU7SUFFbkIsSUFBSSxDQUFTO0lBR2IsSUFBSSxDQUFVO0lBR2QsTUFBTSxDQUFVO0NBQ2pCO0FBUEM7SUFEQyxJQUFBLGVBQUksRUFBQyxtQkFBUSxDQUFDLE1BQU0sRUFBRSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsQ0FBQyx5QkFBVSxDQUFDLElBQUksQ0FBQyxDQUFDOzs2Q0FDM0M7QUFHYjtJQURDLElBQUEsZUFBSSxFQUFDLG1CQUFRLENBQUMsTUFBTSxFQUFFLENBQUMsUUFBUSxFQUFFLENBQUM7OzZDQUNyQjtBQUdkO0lBREMsSUFBQSxlQUFJLEVBQUMsbUJBQVEsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxLQUFLLENBQUMsQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDLFFBQVEsRUFBRSxDQUFDOzsrQ0FDL0I7QUFHbEIsTUFBTSxlQUFlO0lBRW5CLEtBQUssQ0FBUztJQUdkLFVBQVUsQ0FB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