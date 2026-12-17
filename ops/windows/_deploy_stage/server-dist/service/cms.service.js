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
exports.CmsService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const setting_service_1 = require("./setting.service");
const upload_service_1 = require("./upload.service");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
const field_limits_1 = require("../common/field-limits");
function assertLen(value, max, label) {
    if (value != null && String(value).length > max) {
        throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, `${label}不能超过 ${max} 字`);
    }
}
let CmsService = class CmsService {
    mysqlService;
    settingService;
    uploadService;
    // —— 行业分类 ——
    async listSolutionCategories() {
        const rows = await this.mysqlService.query(`SELECT c.*,
        (SELECT COUNT(1) FROM solution s WHERE s.category_id = c.id) AS solution_count
       FROM solution_category c ORDER BY c.sort ASC, c.created_at ASC`);
        return rows.map((r) => ({
            id: r.id,
            name: r.name,
            sort: r.sort,
            status: r.status,
            solutionCount: Number(r.solution_count || 0),
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        }));
    }
    async getSolutionCategory(id) {
        return this.getOne('solution_category', id, (r) => this.mapCategory(r));
    }
    async saveSolutionCategory(id, input) {
        const name = String(input.name || '').trim();
        if (!name)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '分类名称不能为空');
        assertLen(name, field_limits_1.FieldLimit.name, '分类名称');
        const sort = Number(input.sort ?? 0);
        const status = input.status === 0 ? 0 : 1;
        if (id) {
            await this.mysqlService.execute(`UPDATE solution_category SET name=?, sort=?, status=?, updated_at=NOW() WHERE id=?`, [name, sort, status, id]);
            return this.getSolutionCategory(id);
        }
        const newIdVal = (0, crypto_1.newId)('scat');
        try {
            await this.mysqlService.execute(`INSERT INTO solution_category (id,name,sort,status) VALUES (?,?,?,?)`, [newIdVal, name, sort, status]);
        }
        catch (e) {
            if (e?.code === 'ER_DUP_ENTRY') {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '分类名称已存在');
            }
            throw e;
        }
        return this.getSolutionCategory(newIdVal);
    }
    async setSolutionCategoryStatus(id, status) {
        await this.getSolutionCategory(id);
        const next = status === 0 ? 0 : 1;
        await this.mysqlService.execute(`UPDATE solution_category SET status=?, updated_at=NOW() WHERE id=?`, [next, id]);
        return this.getSolutionCategory(id);
    }
    async setSolutionCategorySort(id, sort) {
        await this.getSolutionCategory(id);
        const next = Number.isFinite(Number(sort)) ? Math.trunc(Number(sort)) : 0;
        await this.mysqlService.execute(`UPDATE solution_category SET sort=?, updated_at=NOW() WHERE id=?`, [next, id]);
        return this.getSolutionCategory(id);
    }
    async deleteSolutionCategory(id) {
        await this.getSolutionCategory(id);
        const rows = await this.mysqlService.query(`SELECT COUNT(1) AS cnt FROM solution WHERE category_id = ?`, [id]);
        if (Number(rows[0]?.cnt || 0) > 0) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '该分类下仍有方案，无法删除');
        }
        await this.mysqlService.execute(`DELETE FROM solution_category WHERE id = ?`, [id]);
    }
    // —— 方案 ——
    async listSolutions(query) {
        return this.paged('solution', query, ['title', 'summary'], (r) => this.mapSolution(r), query.categoryId
            ? { sql: 'category_id = ?', params: [query.categoryId] }
            : undefined);
    }
    async saveSolution(id, input) {
        const title = String(input.title || '').trim();
        const categoryId = String(input.categoryId || '').trim();
        if (!title)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '方案标题不能为空');
        if (!categoryId)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请选择行业分类');
        assertLen(title, field_limits_1.FieldLimit.title, '方案标题');
        assertLen(input.summary, field_limits_1.FieldLimit.summary, '摘要');
        assertLen(input.content, field_limits_1.FieldLimit.richText, '正文');
        assertLen(input.coverUrl, field_limits_1.FieldLimit.url, '封面地址');
        const summary = input.summary ?? null;
        const content = input.content ?? null;
        const coverUrl = input.coverUrl || null;
        const coverKey = input.coverKey || null;
        const status = input.status === 0 ? 0 : 1;
        if (id) {
            await this.mysqlService.execute(`UPDATE solution SET title=?, category_id=?, summary=?, content=?, cover_url=?, cover_key=?, status=?, updated_at=NOW() WHERE id=?`, [title, categoryId, summary, content, coverUrl, coverKey, status, id]);
            return this.getSolution(id);
        }
        const newIdVal = (0, crypto_1.newId)('sol');
        await this.mysqlService.execute(`INSERT INTO solution (id,title,category_id,summary,content,cover_url,cover_key,status) VALUES (?,?,?,?,?,?,?,?)`, [newIdVal, title, categoryId, summary, content, coverUrl, coverKey, status]);
        return this.getSolution(newIdVal);
    }
    async getSolution(id) {
        const rows = await this.mysqlService.query(`SELECT s.*, c.name AS category_name
       FROM solution s LEFT JOIN solution_category c ON c.id = s.category_id
       WHERE s.id=? LIMIT 1`, [id]);
        if (!rows.length)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '方案不存在');
        return this.mapSolution(rows[0]);
    }
    async setSolutionStatus(id, status) {
        await this.getSolution(id);
        const next = status === 0 ? 0 : 1;
        await this.mysqlService.execute(`UPDATE solution SET status=?, updated_at=NOW() WHERE id=?`, [next, id]);
        return this.getSolution(id);
    }
    async deleteSolution(id) {
        await this.getSolution(id);
        await this.mysqlService.execute(`DELETE FROM solution WHERE id = ?`, [id]);
    }
    // —— 广告 ——
    async listAds(query) {
        const slotLabels = await this.settingService.getAdSlotLabelMap();
        let extra;
        if (query.slot) {
            extra = { sql: 'slot = ?', params: [query.slot] };
        }
        else if (query.channel === 'web' || query.channel === 'mp') {
            const { slots } = await this.settingService.getAdSlots();
            const values = slots
                .filter((s) => s.channel === query.channel)
                .map((s) => s.value);
            if (!values.length) {
                return { list: [], total: 0, page: 1, pageSize: 20 };
            }
            extra = {
                sql: `slot IN (${values.map(() => '?').join(',')})`,
                params: values,
            };
        }
        return this.paged('ad_item', query, ['title'], (r) => this.mapAd(r, slotLabels), extra);
    }
    async saveAd(id, input) {
        const title = String(input.title || '').trim();
        const slot = String(input.slot || '').trim();
        if (!title)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '广告标题不能为空');
        if (!slot)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请选择广告位');
        assertLen(title, field_limits_1.FieldLimit.title, '广告标题');
        assertLen(input.imageUrl, field_limits_1.FieldLimit.url, '图片地址');
        assertLen(input.linkUrl, field_limits_1.FieldLimit.url, '链接');
        assertLen(input.videoKey, 255, '视频文件');
        const imageUrlRaw = String(input.imageUrl || '').trim();
        const imageUrl = imageUrlRaw && imageUrlRaw.length <= field_limits_1.FieldLimit.url ? imageUrlRaw : null;
        const videoUrlRaw = String(input.videoUrl || '').trim();
        const videoUrl = videoUrlRaw && videoUrlRaw.length <= 1024 ? videoUrlRaw : null;
        const vals = [
            title,
            slot,
            imageUrl,
            input.imageKey || null,
            input.linkUrl || null,
            videoUrl,
            input.videoKey || null,
            input.startAt || null,
            input.endAt || null,
            input.status === 0 ? 0 : 1,
            Number(input.sort ?? 0),
        ];
        if (id) {
            await this.mysqlService.execute(`UPDATE ad_item SET title=?, slot=?, image_url=?, image_key=?, link_url=?, video_url=?, video_key=?, start_at=?, end_at=?, status=?, sort=?, updated_at=NOW() WHERE id=?`, [...vals, id]);
            return this.getAd(id);
        }
        const newIdVal = (0, crypto_1.newId)('ad');
        await this.mysqlService.execute(`INSERT INTO ad_item (id,title,slot,image_url,image_key,link_url,video_url,video_key,start_at,end_at,status,sort)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, [newIdVal, ...vals]);
        return this.getAd(newIdVal);
    }
    async getAd(id) {
        const slotLabels = await this.settingService.getAdSlotLabelMap();
        return this.getOne('ad_item', id, (r) => this.mapAd(r, slotLabels));
    }
    async setAdStatus(id, status) {
        await this.getAd(id);
        const next = status === 0 ? 0 : 1;
        await this.mysqlService.execute(`UPDATE ad_item SET status=?, updated_at=NOW() WHERE id=?`, [next, id]);
        return this.getAd(id);
    }
    async setAdSort(id, sort) {
        await this.getAd(id);
        const next = Number.isFinite(Number(sort)) ? Math.trunc(Number(sort)) : 0;
        await this.mysqlService.execute(`UPDATE ad_item SET sort=?, updated_at=NOW() WHERE id=?`, [next, id]);
        return this.getAd(id);
    }
    async deleteAd(id) {
        await this.getAd(id);
        await this.mysqlService.execute(`DELETE FROM ad_item WHERE id = ?`, [id]);
    }
    // —— 文章 ——
    async listArticles(query) {
        const catLabels = await this.settingService.getArticleCategoryLabelMap();
        return this.paged('article', query, ['title'], (r) => this.mapArticle(r, catLabels), query.category ? { sql: 'category = ?', params: [query.category] } : undefined);
    }
    async saveArticle(id, input) {
        const title = String(input.title || '').trim();
        if (!title)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '文章标题不能为空');
        assertLen(title, field_limits_1.FieldLimit.title, '文章标题');
        assertLen(input.content, field_limits_1.FieldLimit.richText, '正文');
        const category = String(input.category || 'help');
        const content = input.content ?? null;
        const status = input.status === 0 ? 0 : 1;
        if (id) {
            await this.mysqlService.execute(`UPDATE article SET title=?, category=?, content=?, status=?, updated_at=NOW() WHERE id=?`, [title, category, content, status, id]);
            return this.getArticle(id);
        }
        const newIdVal = (0, crypto_1.newId)('art');
        await this.mysqlService.execute(`INSERT INTO article (id,title,category,content,status) VALUES (?,?,?,?,?)`, [newIdVal, title, category, content, status]);
        return this.getArticle(newIdVal);
    }
    async getArticle(id) {
        const catLabels = await this.settingService.getArticleCategoryLabelMap();
        return this.getOne('article', id, (r) => this.mapArticle(r, catLabels));
    }
    async setArticleStatus(id, status) {
        await this.getArticle(id);
        const next = status === 0 ? 0 : 1;
        await this.mysqlService.execute(`UPDATE article SET status=?, updated_at=NOW() WHERE id=?`, [next, id]);
        return this.getArticle(id);
    }
    async deleteArticle(id) {
        await this.getArticle(id);
        await this.mysqlService.execute(`DELETE FROM article WHERE id = ?`, [id]);
    }
    // —— 单页 ——
    async listPages(query) {
        return this.paged('cms_page', query, ['title', 'path'], (r) => this.mapPage(r));
    }
    async savePage(id, input) {
        const title = String(input.title || '').trim();
        const path = String(input.path || '').trim();
        if (!title)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '页面标题不能为空');
        if (!path.startsWith('/')) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '路径需以 / 开头');
        }
        assertLen(title, field_limits_1.FieldLimit.title, '页面标题');
        assertLen(path, field_limits_1.FieldLimit.path, '路径');
        assertLen(input.content, field_limits_1.FieldLimit.richText, '正文');
        const content = input.content ?? null;
        const status = input.status === 0 ? 0 : 1;
        if (id) {
            try {
                await this.mysqlService.execute(`UPDATE cms_page SET title=?, path=?, content=?, status=?, updated_at=NOW() WHERE id=?`, [title, path, content, status, id]);
            }
            catch (e) {
                if (e?.code === 'ER_DUP_ENTRY') {
                    throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '路径已存在');
                }
                throw e;
            }
            return this.getPage(id);
        }
        const newIdVal = (0, crypto_1.newId)('page');
        try {
            await this.mysqlService.execute(`INSERT INTO cms_page (id,title,path,content,status) VALUES (?,?,?,?,?)`, [newIdVal, title, path, content, status]);
        }
        catch (e) {
            if (e?.code === 'ER_DUP_ENTRY') {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '路径已存在');
            }
            throw e;
        }
        return this.getPage(newIdVal);
    }
    async getPage(id) {
        return this.getOne('cms_page', id, (r) => this.mapPage(r));
    }
    async setPageStatus(id, status) {
        await this.getPage(id);
        const next = status === 0 ? 0 : 1;
        await this.mysqlService.execute(`UPDATE cms_page SET status=?, updated_at=NOW() WHERE id=?`, [next, id]);
        return this.getPage(id);
    }
    async deletePage(id) {
        await this.getPage(id);
        await this.mysqlService.execute(`DELETE FROM cms_page WHERE id = ?`, [id]);
    }
    // —— 站内信 ——
    async listMessages(query) {
        const extraParts = [`category <> 'order'`];
        const extraParams = [];
        if (query.status) {
            extraParts.push('status = ?');
            extraParams.push(query.status);
        }
        return this.paged('inbox_message', query, ['title'], (r) => this.mapMessage(r), { sql: extraParts.join(' AND '), params: extraParams });
    }
    async getMessage(id) {
        return this.getOne('inbox_message', id, (r) => this.mapMessage(r));
    }
    async saveMessage(id, input) {
        const title = String(input.title || '').trim();
        if (!title)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '标题不能为空');
        assertLen(title, field_limits_1.FieldLimit.title, '标题');
        assertLen(input.content, field_limits_1.FieldLimit.richText, '内容');
        const audience = 'all';
        let category = String(input.category || 'platform');
        if (!['platform', 'system'].includes(category)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '类型仅支持平台公告或系统通知');
        }
        const content = input.content ?? null;
        let status = String(input.status || 'draft');
        if (!['draft', 'sent'].includes(status))
            status = 'draft';
        const sentAt = status === 'sent' ? new Date() : null;
        if (id) {
            const current = await this.getMessage(id);
            if (current.status === 'sent') {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '已发送的站内信不可再编辑，请新建');
            }
            await this.mysqlService.execute(`UPDATE inbox_message SET title=?, audience=?, category=?, content=?, status=?, sent_at=IFNULL(?, sent_at), updated_at=NOW() WHERE id=?`, [title, audience, category, content, status, sentAt, id]);
            return this.getMessage(id);
        }
        const newIdVal = (0, crypto_1.newId)('msg');
        await this.mysqlService.execute(`INSERT INTO inbox_message (id,title,audience,category,content,status,sent_at) VALUES (?,?,?,?,?,?,?)`, [newIdVal, title, audience, category, content, status, sentAt]);
        return this.getMessage(newIdVal);
    }
    /** 草稿 → 已发送（写 sent_at）；已发送幂等返回 */
    async sendMessage(id) {
        const current = await this.getMessage(id);
        if (current.status === 'sent')
            return current;
        await this.mysqlService.execute(`UPDATE inbox_message SET status='sent', sent_at=NOW(), updated_at=NOW() WHERE id=?`, [id]);
        return this.getMessage(id);
    }
    async deleteMessage(id) {
        const current = await this.getMessage(id);
        if (current.status === 'sent') {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '已发送的站内信不可删除');
        }
        await this.mysqlService.execute(`DELETE FROM inbox_message WHERE id = ?`, [id]);
    }
    // —— 反馈 ——
    async listFeedback(query) {
        return this.paged('user_feedback', query, ['content', 'contact'], (r) => this.mapFeedback(r), query.status ? { sql: 'status = ?', params: [query.status] } : undefined);
    }
    async handleFeedback(id, input) {
        const status = String(input.status || 'done');
        if (!['pending', 'done'].includes(status)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '状态不合法');
        }
        assertLen(input.replyNote, field_limits_1.FieldLimit.note, '处理说明');
        await this.getOne('user_feedback', id, (r) => r);
        await this.mysqlService.execute(`UPDATE user_feedback SET status=?, reply_note=?, updated_at=NOW() WHERE id=?`, [status, input.replyNote ?? null, id]);
        return this.getOne('user_feedback', id, (r) => this.mapFeedback(r));
    }
    // —— helpers ——
    async paged(table, query, keywordFields, mapper, extra) {
        const page = Math.max(1, Number(query.page || 1));
        const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 20)));
        const where = [];
        const params = [];
        if (extra) {
            where.push(extra.sql);
            params.push(...extra.params);
        }
        if (query.status === 0 || query.status === 1) {
            where.push('status = ?');
            params.push(query.status);
        }
        if (query.keyword?.trim() && keywordFields.length) {
            where.push(`(${keywordFields.map((f) => `${f} LIKE ?`).join(' OR ')})`);
            const kw = `%${query.keyword.trim()}%`;
            keywordFields.forEach(() => params.push(kw));
        }
        const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
        const countRows = await this.mysqlService.query(`SELECT COUNT(1) AS total FROM ${table} ${whereSql}`, params);
        const total = Number(countRows[0]?.total || 0);
        const rows = await this.mysqlService.query(`SELECT * FROM ${table} ${whereSql} ORDER BY ${table === 'ad_item' ? 'sort ASC, updated_at DESC' : 'updated_at DESC'} LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]);
        // enrich solutions with category name
        if (table === 'solution' && rows.length) {
            const cats = await this.mysqlService.query(`SELECT id, name FROM solution_category`);
            const map = Object.fromEntries(cats.map((c) => [c.id, c.name]));
            rows.forEach((r) => {
                r.category_name = map[r.category_id] || '';
            });
        }
        return {
            list: await Promise.all(rows.map((r) => Promise.resolve(mapper(r)))),
            total,
            page,
            pageSize,
        };
    }
    async getOne(table, id, mapper) {
        const rows = await this.mysqlService.query(`SELECT * FROM ${table} WHERE id = ? LIMIT 1`, [id]);
        if (!rows.length)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '记录不存在');
        return Promise.resolve(mapper(rows[0]));
    }
    mapCategory(r) {
        return {
            id: r.id,
            name: r.name,
            sort: r.sort,
            status: r.status,
            solutionCount: r.solution_count == null ? undefined : Number(r.solution_count),
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    async mapSolution(r) {
        return {
            id: r.id,
            title: r.title,
            categoryId: r.category_id,
            categoryName: r.category_name || '',
            summary: r.summary,
            content: r.content,
            coverUrl: await this.uploadService.resolveUrl(r.cover_key, r.cover_url),
            coverKey: r.cover_key || null,
            status: r.status,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    async mapAd(r, slotLabels = {}) {
        return {
            id: r.id,
            title: r.title,
            slot: r.slot,
            slotLabel: slotLabels[r.slot] || r.slot,
            imageUrl: await this.uploadService.resolveUrl(r.image_key, r.image_url),
            imageKey: r.image_key,
            linkUrl: r.link_url,
            videoUrl: await this.uploadService.resolveUrl(r.video_key, r.video_url),
            videoKey: r.video_key || null,
            startAt: r.start_at,
            endAt: r.end_at,
            status: r.status,
            sort: r.sort,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    mapArticle(r, catLabels = {}) {
        return {
            id: r.id,
            title: r.title,
            category: r.category,
            categoryLabel: catLabels[r.category] || r.category,
            content: r.content,
            status: r.status,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    mapPage(r) {
        return {
            id: r.id,
            title: r.title,
            path: r.path,
            content: r.content,
            status: r.status,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    mapMessage(r) {
        const audienceLabel = {
            all: '全部受众',
            order_users: '订单用户',
        };
        const statusLabel = {
            draft: '草稿',
            sent: '已发送',
        };
        const categoryLabel = {
            platform: '平台公告',
            system: '系统通知',
            order: '订单消息',
        };
        const category = r.category || 'platform';
        return {
            id: r.id,
            title: r.title,
            audience: r.audience,
            audienceLabel: audienceLabel[r.audience] || r.audience,
            category,
            categoryLabel: categoryLabel[category] || category,
            content: r.content,
            status: r.status,
            statusLabel: statusLabel[r.status] || r.status,
            sentAt: r.sent_at,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    mapFeedback(r) {
        const sourceLabel = { mp: '小程序', web: '官网' };
        const statusLabel = {
            pending: '待处理',
            done: '已处理',
        };
        return {
            id: r.id,
            source: r.source,
            sourceLabel: sourceLabel[r.source] || r.source,
            content: r.content,
            contact: r.contact,
            status: r.status,
            statusLabel: statusLabel[r.status] || r.status,
            replyNote: r.reply_note,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
};
exports.CmsService = CmsService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], CmsService.prototype, "mysqlService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", setting_service_1.SettingService)
], CmsService.prototype, "settingService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", upload_service_1.UploadService)
], CmsService.prototype, "uploadService", void 0);
exports.CmsService = CmsService = __decorate([
    (0, core_1.Provide)()
], CmsService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY21zLnNlcnZpY2UuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvc2VydmljZS9jbXMuc2VydmljZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBaUQ7QUFFakQsbURBQStDO0FBQy9DLHVEQUFtRDtBQUNuRCxxREFBaUQ7QUFDakQsbURBQStDO0FBQy9DLHVEQUFrRDtBQUNsRCw2Q0FBeUM7QUFDekMseURBQW9EO0FBSXBELFNBQVMsU0FBUyxDQUFDLEtBQWdDLEVBQUUsR0FBVyxFQUFFLEtBQWE7SUFDN0UsSUFBSSxLQUFLLElBQUksSUFBSSxJQUFJLE1BQU0sQ0FBQyxLQUFLLENBQUMsQ0FBQyxNQUFNLEdBQUcsR0FBRyxFQUFFLENBQUM7UUFDaEQsTUFBTSxJQUFJLG9CQUFRLENBQUMsdUJBQVMsQ0FBQyxVQUFVLEVBQUUsR0FBRyxLQUFLLFFBQVEsR0FBRyxJQUFJLENBQUMsQ0FBQztJQUNwRSxDQUFDO0FBQ0gsQ0FBQztBQUdNLElBQU0sVUFBVSxHQUFoQixNQUFNLFVBQVU7SUFFckIsWUFBWSxDQUFlO0lBRzNCLGNBQWMsQ0FBaUI7SUFHL0IsYUFBYSxDQUFnQjtJQUU3QixhQUFhO0lBQ2IsS0FBSyxDQUFDLHNCQUFzQjtRQUMxQixNQUFNLElBQUksR0FBRyxNQUFNLElBQUksQ0FBQyxZQUFZLENBQUMsS0FBSyxDQUN4Qzs7c0VBRWdFLENBQ2pFLENBQUM7UUFDRixPQUFPLElBQUksQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLENBQUM7WUFDdEIsRUFBRSxFQUFFLENBQUMsQ0FBQyxFQUFFO1lBQ1IsSUFBSSxFQUFFLENBQUMsQ0FBQyxJQUFJO1lBQ1osSUFBSSxFQUFFLENBQUMsQ0FBQyxJQUFJO1lBQ1osTUFBTSxFQUFFLENBQUMsQ0FBQyxNQUFNO1lBQ2hCLGFBQWEsRUFBRSxNQUFNLENBQUMsQ0FBQyxDQUFDLGNBQWMsSUFBSSxDQUFDLENBQUM7WUFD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