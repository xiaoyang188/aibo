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
exports.WebPublicService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const setting_service_1 = require("./setting.service");
const captcha_service_1 = require("./captcha.service");
const redis_service_1 = require("./redis.service");
const upload_service_1 = require("./upload.service");
const lead_service_1 = require("./lead.service");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
let WebPublicService = class WebPublicService {
    mysqlService;
    settingService;
    captchaService;
    redisService;
    uploadService;
    leadService;
    async getSiteConfig() {
        const raw = (await this.settingService.get('site_config')) || {};
        const cfg = { ...raw };
        // 页脚二维码：有 key 则每次下发长有效签名 URL，避免过期后官网裂图
        if (cfg.qrcodeKey) {
            try {
                cfg.qrcodeUrl = await this.uploadService.signUrl(String(cfg.qrcodeKey), 7 * 24 * 3600);
            }
            catch {
                /* 保留已存 url */
            }
        }
        const defaultStats = [
            { value: '3,000+', label: '服务企业' },
            { value: '50,000+', label: '在租设备' },
            { value: '99.2%', label: '客户满意度' },
            { value: '4h', label: '上门响应' },
        ];
        const aboutStats = Array.isArray(cfg.aboutStats)
            ? cfg.aboutStats
                .slice(0, 4)
                .map((s) => ({
                value: String(s?.value || '').trim(),
                label: String(s?.label || '').trim(),
            }))
                .filter((s) => s.value || s.label)
            : [];
        const footerColumns = this.normalizeFooterColumns(cfg.footerColumns);
        return {
            bizHotline: cfg.bizHotline || '400-888-6688',
            supportHotline: cfg.supportHotline || '',
            serviceHours: cfg.serviceHours || '工作日 9:00 – 18:00',
            welcomeText: cfg.welcomeText || '',
            footerIntro: cfg.footerIntro ||
                '专注企业 IT 设备租赁。官网为品牌展示，不含在线交易；报价与方案请通过线上咨询或电话沟通。',
            qrcodeUrl: cfg.qrcodeUrl || '',
            qrcodeHint: cfg.qrcodeHint || '扫码添加企业客服',
            aboutStats: aboutStats.length ? aboutStats : defaultStats,
            footerColumns,
        };
    }
    async getMonthlyVolumeOptions() {
        const list = await this.settingService.listEnabledMonthlyVolumeLabels();
        return { list };
    }
    defaultFooterColumns() {
        return [
            {
                title: '关于我们',
                showServiceHours: false,
                links: [
                    { label: '公司介绍', type: 'url', value: '/about.html' },
                    {
                        label: '用户协议',
                        type: 'url',
                        value: '/page.html?path=/agreement',
                    },
                    {
                        label: '隐私政策',
                        type: 'url',
                        value: '/page.html?path=/privacy',
                    },
                ],
            },
            {
                title: '行业方案',
                showServiceHours: false,
                links: [
                    { label: '全部方案', type: 'url', value: '/solutions.html' },
                    {
                        label: '智慧教育',
                        type: 'url',
                        value: '/solutions.html?categoryId=scat_edu',
                    },
                    {
                        label: '企业办公',
                        type: 'url',
                        value: '/solutions.html?categoryId=scat_office',
                    },
                ],
            },
            {
                title: '服务中心',
                showServiceHours: true,
                links: [
                    { label: '在线咨询', type: 'url', value: '/consult.html' },
                    { label: '帮助中心', type: 'url', value: '/help.html' },
                    { label: '常见问题', type: 'url', value: '/help.html' },
                ],
            },
        ];
    }
    resolveFooterHref(type, value) {
        const v = value.trim();
        if (!v)
            return '';
        if (type === 'article') {
            return `/help.html?id=${encodeURIComponent(v)}`;
        }
        if (type === 'solution') {
            return `/solution.html?id=${encodeURIComponent(v)}`;
        }
        return v;
    }
    normalizeFooterColumns(raw) {
        const defaults = this.defaultFooterColumns().map((col) => ({
            ...col,
            links: col.links.map((l) => ({
                ...l,
                href: this.resolveFooterHref(l.type, l.value),
            })),
        }));
        if (!Array.isArray(raw) || !raw.length)
            return defaults;
        return raw.slice(0, 3).map((col, i) => {
            const fallback = defaults[i] || defaults[0];
            const links = Array.isArray(col?.links)
                ? col.links
                    .slice(0, 8)
                    .map((link) => {
                    const type = ['article', 'solution', 'url'].includes(link?.type)
                        ? String(link.type)
                        : 'url';
                    const value = String(link?.value || '').trim();
                    const label = String(link?.label || '').trim();
                    const href = this.resolveFooterHref(type, value);
                    if (!label || !href)
                        return null;
                    return { label, type, value, href };
                })
                    .filter(Boolean)
                : fallback.links;
            return {
                title: String(col?.title || fallback.title).trim() || fallback.title,
                showServiceHours: Boolean(col?.showServiceHours ?? fallback.showServiceHours),
                links: links.length ? links : fallback.links,
            };
        });
    }
    async getHomeConfig() {
        return this.settingService.get('home_config');
    }
    async listAds(slot) {
        const where = [`status = 1`, `(start_at IS NULL OR start_at <= CURDATE())`, `(end_at IS NULL OR end_at >= CURDATE())`];
        const params = [];
        if (slot?.trim()) {
            where.push('slot = ?');
            params.push(slot.trim());
        }
        const rows = await this.mysqlService.query(`SELECT id, title, slot, image_url, image_key, link_url, video_url, video_key, start_at, end_at, sort
       FROM ad_item
       WHERE ${where.join(' AND ')}
       ORDER BY sort ASC, updated_at DESC`, params);
        const slotLabel = await this.settingService.getAdSlotLabelMap();
        return Promise.all(rows.map(async (r) => ({
            id: r.id,
            title: r.title,
            slot: r.slot,
            slotLabel: slotLabel[r.slot] || r.slot,
            imageUrl: await this.uploadService.resolveUrl(r.image_key, r.image_url),
            linkUrl: r.link_url,
            videoUrl: await this.uploadService.resolveUrl(r.video_key, r.video_url),
            startAt: r.start_at,
            endAt: r.end_at,
            sort: r.sort,
        })));
    }
    async listSolutionCategories() {
        const rows = await this.mysqlService.query(`SELECT id, name, sort FROM solution_category WHERE status = 1 ORDER BY sort ASC, created_at ASC`);
        return rows.map((r) => ({
            id: r.id,
            name: r.name,
            sort: r.sort,
        }));
    }
    async listSolutions(query) {
        const page = Math.max(1, Number(query.page || 1));
        const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
        const where = ['s.status = 1'];
        const params = [];
        if (query.categoryId?.trim()) {
            where.push('s.category_id = ?');
            params.push(query.categoryId.trim());
        }
        const keyword = String(query.keyword || '').trim();
        if (keyword) {
            where.push('(s.title LIKE ? OR s.summary LIKE ?)');
            const like = `%${keyword}%`;
            params.push(like, like);
        }
        const whereSql = `WHERE ${where.join(' AND ')}`;
        const countRows = await this.mysqlService.query(`SELECT COUNT(1) AS total FROM solution s ${whereSql}`, params);
        const total = Number(countRows[0]?.total || 0);
        const rows = await this.mysqlService.query(`SELECT s.id, s.title, s.category_id, s.summary, s.cover_url, s.cover_key, s.created_at, s.updated_at, c.name AS category_name
       FROM solution s
       LEFT JOIN solution_category c ON c.id = s.category_id
       ${whereSql}
       ORDER BY s.updated_at DESC
       LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]);
        const list = [];
        for (const r of rows) {
            const coverUrl = await this.uploadService.resolveUrl(r.cover_key, r.cover_url);
            list.push({
                id: r.id,
                title: r.title,
                categoryId: r.category_id,
                categoryName: r.category_name || '',
                summary: r.summary,
                coverUrl,
                createdAt: r.created_at,
                updatedAt: r.updated_at,
            });
        }
        return {
            list,
            total,
            page,
            pageSize,
        };
    }
    async getSolution(id) {
        const rows = await this.mysqlService.query(`SELECT s.*, c.name AS category_name
       FROM solution s
       LEFT JOIN solution_category c ON c.id = s.category_id
       WHERE s.id = ? AND s.status = 1 LIMIT 1`, [id]);
        if (!rows.length)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '方案不存在或未发布');
        const r = rows[0];
        const coverUrl = await this.uploadService.resolveUrl(r.cover_key, r.cover_url);
        return {
            id: r.id,
            title: r.title,
            categoryId: r.category_id,
            categoryName: r.category_name || '',
            summary: r.summary,
            content: r.content,
            coverUrl,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    async listArticles(query) {
        const page = Math.max(1, Number(query.page || 1));
        const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
        const where = ['status = 1'];
        const params = [];
        if (query.category?.trim()) {
            where.push('category = ?');
            params.push(query.category.trim());
        }
        const whereSql = `WHERE ${where.join(' AND ')}`;
        const countRows = await this.mysqlService.query(`SELECT COUNT(1) AS total FROM article ${whereSql}`, params);
        const total = Number(countRows[0]?.total || 0);
        const rows = await this.mysqlService.query(`SELECT id, title, category, content, updated_at, created_at
       FROM article ${whereSql}
       ORDER BY updated_at DESC
       LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]);
        return {
            list: rows.map((r) => ({
                id: r.id,
                title: r.title,
                category: r.category,
                content: r.content,
                createdAt: r.created_at,
                updatedAt: r.updated_at,
            })),
            total,
            page,
            pageSize,
        };
    }
    async getArticle(id) {
        const rows = await this.mysqlService.query(`SELECT id, title, category, content, created_at, updated_at
       FROM article WHERE id = ? AND status = 1 LIMIT 1`, [id]);
        if (!rows.length)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '文章不存在或未发布');
        const r = rows[0];
        return {
            id: r.id,
            title: r.title,
            category: r.category,
            content: r.content,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    async createCaptchaChallenge() {
        return this.captchaService.createChallenge();
    }
    async verifyCaptchaChallenge(challengeId, answer) {
        return this.captchaService.verifyChallenge(challengeId, answer);
    }
    async getPageByPath(path) {
        const p = String(path || '').trim();
        if (!p.startsWith('/')) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '路径需以 / 开头');
        }
        const rows = await this.mysqlService.query(`SELECT id, title, path, content, updated_at
       FROM cms_page WHERE path = ? AND status = 1 LIMIT 1`, [p]);
        if (!rows.length)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '页面不存在或未发布');
        const r = rows[0];
        return {
            id: r.id,
            title: r.title,
            path: r.path,
            content: r.content,
            updatedAt: r.updated_at,
        };
    }
    /**
     * 官网合作咨询留资：只读线索，不进入签约转化
     */
    async submitCoopLead(input) {
        await this.captchaService.assertValid(input.captchaToken);
        const contactName = String(input.contactName || '').trim();
        const phone = String(input.phone || '').trim();
        const city = String(input.city || '').trim();
        const monthlyVolume = String(input.monthlyVolume || '').trim();
        const industryNeed = String(input.industryNeed || '').trim() || null;
        if (!contactName)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写称呼');
        if (!(0, crypto_1.isMobilePhone)(phone)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写正确的手机号');
        }
        if (!city)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写城市');
        if (!monthlyVolume)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请选择月打印量');
        const ip = input.ip || 'unknown';
        const limitKey = `web:coop:ip:${ip}`;
        const count = Number((await this.redisService.get(limitKey)) || '0');
        if (count >= 10) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.RATE_LIMIT, '提交过于频繁，请稍后再试');
        }
        const lead = await this.leadService.create({
            source: 'web_coop',
            contactName,
            phone,
            city,
            monthlyVolume,
            industryNeed,
        });
        if (count === 0) {
            await this.redisService.setex(limitKey, 3600, '1');
        }
        else {
            await this.redisService.incr(limitKey);
        }
        return { id: lead.id, code: lead.code };
    }
};
exports.WebPublicService = WebPublicService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], WebPublicService.prototype, "mysqlService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", setting_service_1.SettingService)
], WebPublicService.prototype, "settingService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", captcha_service_1.CaptchaService)
], WebPublicService.prototype, "captchaService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", redis_service_1.RedisService)
], WebPublicService.prototype, "redisService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", upload_service_1.UploadService)
], WebPublicService.prototype, "uploadService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", lead_service_1.LeadService)
], WebPublicService.prototype, "leadService", void 0);
exports.WebPublicService = WebPublicService = __decorate([
    (0, core_1.Provide)()
], WebPublicService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2ViLXB1YmxpYy5zZXJ2aWNlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3NlcnZpY2Uvd2ViLXB1YmxpYy5zZXJ2aWNlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7OztBQUFBLHlDQUFpRDtBQUVqRCxtREFBK0M7QUFDL0MsdURBQW1EO0FBQ25ELHVEQUFtRDtBQUNuRCxtREFBK0M7QUFDL0MscURBQWlEO0FBQ2pELGlEQUE2QztBQUM3QyxtREFBK0M7QUFDL0MsdURBQWtEO0FBQ2xELDZDQUFpRDtBQUcxQyxJQUFNLGdCQUFnQixHQUF0QixNQUFNLGdCQUFnQjtJQUUzQixZQUFZLENBQWU7SUFHM0IsY0FBYyxDQUFpQjtJQUcvQixjQUFjLENBQWlCO0lBRy9CLFlBQVksQ0FBZTtJQUczQixhQUFhLENBQWdCO0lBRzdCLFdBQVcsQ0FBYztJQUV6QixLQUFLLENBQUMsYUFBYTtRQUNqQixNQUFNLEdBQUcsR0FBRyxDQUFDLE1BQU0sSUFBSSxDQUFDLGNBQWMsQ0FBQyxHQUFHLENBQUMsYUFBYSxDQUFDLENBQUMsSUFBSSxFQUFFLENBQUM7UUFDakUsTUFBTSxHQUFHLEdBQXdCLEVBQUUsR0FBRyxHQUFHLEVBQUUsQ0FBQztRQUM1Qyx1Q0FBdUM7UUFDdkMsSUFBSSxHQUFHLENBQUMsU0FBUyxFQUFFLENBQUM7WUFDbEIsSUFBSSxDQUFDO2dCQUNILEdBQUcsQ0FBQyxTQUFTLEdBQUcsTUFBTSxJQUFJLENBQUMsYUFBYSxDQUFDLE9BQU8sQ0FDOUMsTUFBTSxDQUFDLEdBQUcsQ0FBQyxTQUFTLENBQUMsRUFDckIsQ0FBQyxHQUFHLEVBQUUsR0FBRyxJQUFJLENBQ2QsQ0FBQztZQUNKLENBQUM7WUFBQyxNQUFNLENBQUM7Z0JBQ1AsY0FBYztZQUNoQixDQUFDO1FBQ0gsQ0FBQztRQUNELE1BQU0sWUFBWSxHQUFHO1lBQ25CLEVBQUUsS0FBSyxFQUFFLFFBQVEsRUFBRSxLQUFLLEVBQUUsTUFBTSxFQUFFO1lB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