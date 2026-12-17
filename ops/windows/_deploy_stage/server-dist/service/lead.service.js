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
exports.LeadService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const admin_notice_service_1 = require("./admin-notice.service");
const mp_message_service_1 = require("./mp-message.service");
const setting_service_1 = require("./setting.service");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
const SOURCE_LABEL = {
    mp_list: '小程序 · 清单提交',
    mp_device: '小程序 · 单设备咨询',
    mp_rent: '小程序 · 租机表单',
    web_coop: '官网 · 合作咨询',
    admin: '后台 · 手工录入',
};
const STATUS_LABEL = {
    pending: '待跟进',
    following: '跟进中',
    contracted: '已签合同',
    invalid: '无效线索',
};
const EXPORT_FIELD_MAP = {
    code: { label: '线索编号' },
    source: { label: '来源' },
    contactName: { label: '称呼' },
    phone: { label: '手机' },
    city: { label: '城市' },
    monthlyVolume: { label: '月打印量' },
    industryNeed: { label: '行业及需求' },
    followStatus: { label: '跟进状态' },
    salesName: { label: '商务' },
    followNote: { label: '跟进备注' },
    contractNo: { label: '合同编号' },
    monthlyRent: { label: '确认月租' },
    leaseMonths: { label: '租期月数' },
    createdAt: { label: '留资时间' },
};
const EXPORT_FIELD_KEYS = Object.keys(EXPORT_FIELD_MAP);
/** 小程序端对用户展示的状态文案 */
const MP_STATUS_LABEL = {
    pending: '待跟进',
    following: '待跟进',
    contracted: '已签合同',
    invalid: '已关闭',
};
function ymd(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
}
function formatDateOnly(input) {
    if (!input)
        return new Date().toISOString().slice(0, 10);
    if (typeof input === 'string')
        return input.slice(0, 10);
    return input.toISOString().slice(0, 10);
}
let LeadService = class LeadService {
    mysqlService;
    adminNoticeService;
    mpMessageService;
    settingService;
    async list(query) {
        const page = Math.max(1, Number(query.page || 1));
        const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 20)));
        const { whereSql, params } = this.buildListFilter(query);
        const countRows = await this.mysqlService.query(`SELECT COUNT(1) AS total FROM lead_intent ${whereSql}`, params);
        const total = Number(countRows[0]?.total || 0);
        const rows = await this.mysqlService.query(`SELECT * FROM lead_intent ${whereSql}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]);
        return {
            list: rows.map((r) => this.toDto(r)),
            total,
            page,
            pageSize,
        };
    }
    async listBySalesName(salesName) {
        const name = String(salesName || '').trim();
        if (!name)
            return [];
        const rows = await this.mysqlService.query(`SELECT * FROM lead_intent WHERE sales_name = ?
       ORDER BY created_at DESC
       LIMIT 200`, [name]);
        return rows.map((r) => this.toDto(r));
    }
    /** 导出当前筛选条件下全部线索（上限 5000） */
    async exportCsv(query) {
        const { whereSql, params } = this.buildListFilter(query);
        const rows = await this.mysqlService.query(`SELECT * FROM lead_intent ${whereSql}
       ORDER BY created_at DESC
       LIMIT 5000`, params);
        const mask = query.mask !== false;
        const selected = this.normalizeExportFields(query.fields);
        const header = selected.map((key) => EXPORT_FIELD_MAP[key].label);
        const lines = [header.map((h) => this.csvCell(h)).join(',')];
        for (const r of rows) {
            const dto = this.toDto(r);
            const phone = String(dto.phone || '');
            const name = String(dto.contactName || '');
            const values = {
                code: dto.code,
                source: dto.sourceLabel,
                contactName: mask ? this.maskName(name) : name,
                phone: mask ? (0, crypto_1.maskPhone)(phone) : phone,
                city: dto.city || '',
                monthlyVolume: dto.monthlyVolume || '',
                industryNeed: dto.industryNeed || '',
                followStatus: dto.followStatusLabel,
                salesName: dto.salesName || '',
                followNote: dto.followNote || '',
                contractNo: dto.contractNo || '',
                monthlyRent: dto.monthlyRent == null ? '' : String(dto.monthlyRent),
                leaseMonths: dto.leaseMonths == null ? '' : String(dto.leaseMonths),
                createdAt: dto.createdAt
                    ? String(dto.createdAt).replace('T', ' ').slice(0, 19)
                    : '',
            };
            lines.push(selected.map((key) => this.csvCell(values[key])).join(','));
        }
        return `\uFEFF${lines.join('\r\n')}`;
    }
    normalizeExportFields(fields) {
        const keys = (fields || [])
            .map((f) => String(f || '').trim())
            .filter((f) => f in EXPORT_FIELD_MAP);
        return keys.length ? keys : [...EXPORT_FIELD_KEYS];
    }
    maskName(name) {
        const s = String(name || '').trim();
        if (!s)
            return '';
        if (s.length === 1)
            return `${s}*`;
        return `${s.slice(0, 1)}${'*'.repeat(Math.min(s.length - 1, 2))}`;
    }
    buildListFilter(query) {
        const where = [];
        const params = [];
        if (query.source && SOURCE_LABEL[query.source]) {
            where.push('source = ?');
            params.push(query.source);
        }
        if (query.followStatus &&
            STATUS_LABEL[query.followStatus]) {
            where.push('follow_status = ?');
            params.push(query.followStatus);
        }
        if (query.keyword?.trim()) {
            const kw = `%${query.keyword.trim()}%`;
            where.push('(code LIKE ? OR contact_name LIKE ? OR phone LIKE ? OR city LIKE ?)');
            params.push(kw, kw, kw, kw);
        }
        return {
            whereSql: where.length ? `WHERE ${where.join(' AND ')}` : '',
            params,
        };
    }
    csvCell(value) {
        const s = String(value ?? '');
        if (/[",\r\n]/.test(s)) {
            return `"${s.replace(/"/g, '""')}"`;
        }
        return s;
    }
    /** 小程序：按登录账号查本人意向（与留资手机号无关） */
    async listByMpUser(query) {
        const mpUserId = String(query.mpUserId || '').trim();
        if (!mpUserId) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '用户无效');
        }
        const page = Math.max(1, Number(query.page || 1));
        const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
        const where = ['mp_user_id = ?'];
        const params = [mpUserId];
        const tab = query.tab || 'all';
        if (tab === 'waiting') {
            where.push(`follow_status IN ('pending','following')`);
        }
        else if (tab === 'signed') {
            where.push(`follow_status = 'contracted'`);
        }
        const whereSql = `WHERE ${where.join(' AND ')}`;
        const countRows = await this.mysqlService.query(`SELECT COUNT(1) AS total FROM lead_intent ${whereSql}`, params);
        const total = Number(countRows[0]?.total || 0);
        const rows = await this.mysqlService.query(`SELECT * FROM lead_intent ${whereSql}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]);
        return {
            list: rows.map((r) => this.toMpPublic(r)),
            total,
            page,
            pageSize,
        };
    }
    /** @deprecated 小程序已改按 mp_user_id 查询，保留仅供兼容 */
    async listByPhone(query) {
        const phone = String(query.phone || '').trim();
        if (!(0, crypto_1.isMobilePhone)(phone)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '手机号无效');
        }
        const page = Math.max(1, Number(query.page || 1));
        const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
        const where = ['phone = ?'];
        const params = [phone];
        const tab = query.tab || 'all';
        if (tab === 'waiting') {
            where.push(`follow_status IN ('pending','following')`);
        }
        else if (tab === 'signed') {
            where.push(`follow_status = 'contracted'`);
        }
        const whereSql = `WHERE ${where.join(' AND ')}`;
        const countRows = await this.mysqlService.query(`SELECT COUNT(1) AS total FROM lead_intent ${whereSql}`, params);
        const total = Number(countRows[0]?.total || 0);
        const rows = await this.mysqlService.query(`SELECT * FROM lead_intent ${whereSql}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]);
        return {
            list: rows.map((r) => this.toMpPublic(r)),
            total,
            page,
            pageSize,
        };
    }
    async getById(id) {
        const rows = await this.mysqlService.query(`SELECT * FROM lead_intent WHERE id = ? LIMIT 1`, [id]);
        if (!rows.length)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '线索不存在');
        const dto = this.toDto(rows[0]);
        if (dto.orderId) {
            const orders = await this.mysqlService.query(`SELECT id, code, status FROM lease_order WHERE id = ? LIMIT 1`, [dto.orderId]);
            if (orders.length) {
                dto.orderCode = orders[0].code;
                dto.orderStatus = orders[0].status;
                dto.orderStatusLabel =
                    {
                        pending_install: '待装机',
                        fulfilling: '已装机',
                        done: '已完成',
                        cancelled: '已取消',
                    }[orders[0].status] || orders[0].status;
            }
        }
        return dto;
    }
    /** 后台手工录入线索（前台留资未接通前的闭环入口） */
    async create(input) {
        const contactName = String(input.contactName || '').trim();
        const phone = String(input.phone || '').trim();
        if (!contactName) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写联系人');
        }
        if (!(0, crypto_1.isMobilePhone)(phone)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写正确手机号');
        }
        const source = (input.source || 'admin');
        if (!SOURCE_LABEL[source]) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '线索来源不合法');
        }
        if (source !== 'admin' && input.monthlyVolume?.trim()) {
            await this.settingService.assertMonthlyVolume(input.monthlyVolume);
        }
        const id = (0, crypto_1.newId)('lead');
        const code = await this.nextLeadCode();
        const devices = Array.isArray(input.devices) ? input.devices : [];
        const readOnly = source === 'web_coop' ? 1 : 0;
        await this.mysqlService.execute(`INSERT INTO lead_intent
        (id, code, source, contact_name, phone, city, monthly_volume, industry_need,
         devices_json, sales_name, follow_status, follow_note, read_only, mp_user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON), ?, 'pending', ?, ?, ?)`, [
            id,
            code,
            source,
            contactName,
            phone,
            input.city?.trim() || null,
            input.monthlyVolume?.trim() || null,
            input.industryNeed?.trim() || null,
            JSON.stringify(devices),
            input.salesName?.trim() || null,
            input.followNote?.trim() || null,
            readOnly,
            input.mpUserId?.trim() || null,
        ]);
        // 前台留资写入后台消息提醒；手工录入不打扰
        if (source !== 'admin') {
            try {
                await this.adminNoticeService.notifyNewLead({
                    leadId: id,
                    code,
                    contactName,
                    city: input.city,
                    sourceLabel: SOURCE_LABEL[source],
                });
            }
            catch {
                /* 提醒失败不影响留资主流程 */
            }
        }
        return this.getById(id);
    }
    async follow(id, input) {
        const current = await this.getById(id);
        if (current.readOnly) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '该线索仅可查看，不可跟进操作');
        }
        if (current.followStatus === 'contracted') {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '线索已签合同，请在订单中继续履约');
        }
        if (input.followStatus === 'contracted') {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请通过「上传合同并转入订单」完成签约转化');
        }
        const fields = [];
        const params = [];
        if (input.salesName !== undefined) {
            fields.push('sales_name = ?');
            params.push(input.salesName?.trim() || null);
        }
        if (input.followStatus) {
            if (!STATUS_LABEL[input.followStatus]) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '跟进状态不合法');
            }
            fields.push('follow_status = ?');
            params.push(input.followStatus);
        }
        if (input.followNote !== undefined) {
            fields.push('follow_note = ?');
            params.push(input.followNote?.trim() || null);
        }
        if (!fields.length)
            return current;
        params.push(id);
        await this.mysqlService.execute(`UPDATE lead_intent SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, params);
        return this.getById(id);
    }
    /**
     * 上传合同并签约转化：线索 → 已签合同，自动创建客户 + 待装机订单
     */
    async signContract(id, input) {
        const lead = await this.getById(id);
        if (lead.readOnly) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '该线索仅可查看，不可签约转化');
        }
        if (lead.followStatus === 'invalid') {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '无效线索不可签约');
        }
        if (lead.orderId) {
            return this.getById(id);
        }
        const salesName = (input.salesName || lead.salesName || '').trim();
        if (!salesName) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请先关联商务人员');
        }
        const contractUrl = String(input.contractUrl || '').trim();
        if (!contractUrl) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请上传已签合同文件');
        }
        const monthlyRent = Number(input.monthlyRent);
        if (!Number.isFinite(monthlyRent) || monthlyRent < 0) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '确认月租不合法');
        }
        const leaseMonths = Number(input.leaseMonths);
        if (![12, 24, 36].includes(leaseMonths) && !(leaseMonths > 0)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '租期不合法');
        }
        const signedAt = formatDateOnly(input.signedAt);
        const contractNo = String(input.contractNo || '').trim() || `CT-${ymd()}-${(0, crypto_1.randomDigits)(4)}`;
        const orderCode = await this.nextOrderCode();
        const orderId = (0, crypto_1.newId)('ord');
        const deviceSummary = this.buildDeviceSummary(lead.devices);
        const customerId = await this.ensureContractCustomer(lead);
        await this.mysqlService.execute(`INSERT INTO lease_order
        (id, code, customer_id, customer_name, device_summary, sales_name, signed_at, status, lead_id,
         contract_no, monthly_rent, lease_months, contract_url, contract_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_install', ?, ?, ?, ?, ?, ?)`, [
            orderId,
            orderCode,
            customerId,
            lead.contactName || lead.phone,
            deviceSummary,
            salesName,
            signedAt,
            id,
            contractNo,
            monthlyRent,
            leaseMonths,
            contractUrl,
            input.contractKey || null,
        ]);
        await this.mysqlService.execute(`UPDATE lead_intent SET
         sales_name = ?,
         follow_status = 'contracted',
         order_id = ?,
         contract_no = ?,
         contract_url = ?,
         contract_key = ?,
         monthly_rent = ?,
         lease_months = ?,
         signed_at = ?,
         updated_at = NOW()
       WHERE id = ?`, [
            salesName,
            orderId,
            contractNo,
            contractUrl,
            input.contractKey || null,
            monthlyRent,
            leaseMonths,
            signedAt,
            id,
        ]);
        await this.mpMessageService.notifyOrderSigned(orderId, orderCode);
        return this.getById(id);
    }
    async nextOrderCode() {
        for (let i = 0; i < 5; i++) {
            const code = `AO-${ymd()}-${(0, crypto_1.randomDigits)(4)}`;
            const rows = await this.mysqlService.query(`SELECT id FROM lease_order WHERE code = ? LIMIT 1`, [code]);
            if (!rows.length)
                return code;
        }
        return `AO-${ymd()}-${(0, crypto_1.randomDigits)(6)}`;
    }
    async nextLeadCode() {
        for (let i = 0; i < 5; i++) {
            const code = `LZ${ymd()}${(0, crypto_1.randomDigits)(4)}`;
            const rows = await this.mysqlService.query(`SELECT id FROM lead_intent WHERE code = ? LIMIT 1`, [code]);
            if (!rows.length)
                return code;
        }
        return `LZ${ymd()}${(0, crypto_1.randomDigits)(6)}`;
    }
    buildDeviceSummary(devices) {
        if (!devices?.length)
            return '租赁设备';
        return devices
            .map((d) => {
            const name = d.name || '设备';
            const qty = Number(d.qty) || 1;
            return `${name} ×${qty}`;
        })
            .join('、')
            .slice(0, 240);
    }
    async ensureContractCustomer(lead) {
        const phone = String(lead.phone || '').trim();
        if (phone) {
            const exist = await this.mysqlService.query(`SELECT id FROM customer WHERE phone = ? LIMIT 1`, [phone]);
            if (exist.length) {
                await this.mysqlService.execute(`UPDATE customer SET
             type = 'contract',
             name = ?,
             contact_name = ?,
             phone = ?,
             city = COALESCE(?, city),
             last_active_at = NOW(),
             updated_at = NOW()
           WHERE id = ?`, [
                    lead.contactName || phone,
                    lead.contactName || null,
                    phone,
                    lead.city || null,
                    exist[0].id,
                ]);
                return exist[0].id;
            }
        }
        const id = (0, crypto_1.newId)('cust');
        await this.mysqlService.execute(`INSERT INTO customer (id, name, type, contact_name, phone, city, last_active_at)
       VALUES (?, ?, 'contract', ?, ?, ?, NOW())`, [
            id,
            lead.contactName || phone || '签约客户',
            lead.contactName || null,
            phone || null,
            lead.city || null,
        ]);
        return id;
    }
    parseDevices(raw) {
        if (Array.isArray(raw))
            return raw;
        if (typeof raw === 'string') {
            try {
                const parsed = JSON.parse(raw);
                return Array.isArray(parsed) ? parsed : [];
            }
            catch {
                return [];
            }
        }
        return [];
    }
    toDto(r) {
        const source = r.source;
        const followStatus = r.follow_status;
        return {
            id: r.id,
            code: r.code,
            source,
            sourceLabel: SOURCE_LABEL[source] || r.source,
            contactName: r.contact_name,
            phone: r.phone,
            city: r.city,
            monthlyVolume: r.monthly_volume,
            industryNeed: r.industry_need,
            devices: this.parseDevices(r.devices_json),
            salesName: r.sales_name,
            followStatus,
            followStatusLabel: STATUS_LABEL[followStatus] || r.follow_status,
            followNote: r.follow_note,
            readOnly: r.read_only === 1,
            orderId: r.order_id,
            orderCode: undefined,
            orderStatus: undefined,
            orderStatusLabel: undefined,
            contractNo: r.contract_no,
            contractUrl: r.contract_url,
            contractKey: r.contract_key,
            monthlyRent: r.monthly_rent == null ? null : Number(r.monthly_rent),
            leaseMonths: r.lease_months,
            signedAt: r.signed_at,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    /** 小程序公开字段：不含明文手机号 */
    toMpPublic(r) {
        const source = r.source;
        const followStatus = r.follow_status;
        return {
            id: r.id,
            code: r.code,
            source,
            sourceLabel: SOURCE_LABEL[source] || r.source,
            contactName: r.contact_name,
            contactPhone: r.phone ? (0, crypto_1.maskPhone)(String(r.phone)) : '',
            city: r.city || '',
            companyName: r.industry_need || '',
            devices: this.parseDevices(r.devices_json),
            followStatus,
            followStatusLabel: MP_STATUS_LABEL[followStatus] || r.follow_status,
            orderId: r.order_id || null,
            createdAt: r.created_at,
        };
    }
};
exports.LeadService = LeadService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], LeadService.prototype, "mysqlService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", admin_notice_service_1.AdminNoticeService)
], LeadService.prototype, "adminNoticeService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mp_message_service_1.MpMessageService)
], LeadService.prototype, "mpMessageService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", setting_service_1.SettingService)
], LeadService.prototype, "settingService", void 0);
exports.LeadService = LeadService = __decorate([
    (0, core_1.Provide)()
], LeadService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibGVhZC5zZXJ2aWNlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3NlcnZpY2UvbGVhZC5zZXJ2aWNlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7OztBQUFBLHlDQUFpRDtBQUVqRCxtREFBK0M7QUFDL0MsaUVBQTREO0FBQzVELDZEQUF3RDtBQUN4RCx1REFBbUQ7QUFDbkQsbURBQStDO0FBQy9DLHVEQUFrRDtBQUNsRCw2Q0FBaUY7QUF3Q2pGLE1BQU0sWUFBWSxHQUErQjtJQUMvQyxPQUFPLEVBQUUsWUFBWTtJQUNyQixTQUFTLEVBQUUsYUFBYTtJQUN4QixPQUFPLEVBQUUsWUFBWTtJQUNyQixRQUFRLEVBQUUsV0FBVztJQUNyQixLQUFLLEVBQUUsV0FBVztDQUNuQixDQUFDO0FBRUYsTUFBTSxZQUFZLEdBQXFDO0lBQ3JELE9BQU8sRUFBRSxLQUFLO0lBQ2QsU0FBUyxFQUFFLEtBQUs7SUFDaEIsVUFBVSxFQUFFLE1BQU07SUFDbEIsT0FBTyxFQUFFLE1BQU07Q0FDaEIsQ0FBQztBQUVGLE1BQU0sZ0JBQWdCLEdBQUc7SUFDdkIsSUFBSSxFQUFFLEVBQUUsS0FBSyxFQUFFLE1BQU0sRUFBRTtJQUN2QixNQUFNLEVBQUUsRUFBRSxLQUFLLEVBQUUsSUFBSSxFQUFFO0lBQ3ZCLFdBQVcsRUFBRSxFQUFFLEtBQUssRUFBRSxJQUFJLEVBQUU7SUFDNUIsS0FBSyxFQUFFLEVBQUUsS0FBSyxFQUFFLElBQUksRUFBRTtJQUN0QixJQUFJLEVBQUUsRUFBRSxLQUFLLEVBQUUsSUFBSSxFQUFFO0lBQ3JCLGFBQWEsRUFBRSxFQUFFLEtBQUssRUFBRSxNQUFNLEVBQUU7SUFDaEMsWUFBWSxFQUFFLEVBQUUsS0FBSyxFQUFFLE9BQU8sRUFBRTtJQUNoQyxZQUFZLEVBQUUsRUFBRSxLQUFLLEVBQUUsTUFBTSxFQUFFO0lBQy9CLFNBQVMsRUFBRSxFQUFFLEtBQUssRUFBRSxJQUFJLEVBQUU7SUFDMUIsVUFBVSxFQUFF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