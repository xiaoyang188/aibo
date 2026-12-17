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
exports.OrderService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const upload_service_1 = require("./upload.service");
const mp_message_service_1 = require("./mp-message.service");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
const STATUS_LABEL = {
    pending_install: '待装机',
    fulfilling: '已装机',
    done: '已完成',
    cancelled: '已取消',
};
function formatDateOnly(input) {
    if (!input)
        return new Date().toISOString().slice(0, 10);
    if (typeof input === 'string')
        return input.slice(0, 10);
    return input.toISOString().slice(0, 10);
}
function ymd(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
}
let OrderService = class OrderService {
    mysqlService;
    uploadService;
    mpMessageService;
    async list(query) {
        const page = Math.max(1, Number(query.page || 1));
        const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 20)));
        const where = [];
        const params = [];
        if (query.status && STATUS_LABEL[query.status]) {
            where.push('status = ?');
            params.push(query.status);
        }
        if (query.keyword?.trim()) {
            const kw = `%${query.keyword.trim()}%`;
            where.push('(code LIKE ? OR customer_name LIKE ? OR device_summary LIKE ? OR sales_name LIKE ?)');
            params.push(kw, kw, kw, kw);
        }
        const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
        const countRows = await this.mysqlService.query(`SELECT COUNT(1) AS total FROM lease_order ${whereSql}`, params);
        const total = Number(countRows[0]?.total || 0);
        const rows = await this.mysqlService.query(`SELECT * FROM lease_order ${whereSql}
       ORDER BY updated_at DESC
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
        const rows = await this.mysqlService.query(`SELECT * FROM lease_order WHERE sales_name = ?
       ORDER BY updated_at DESC
       LIMIT 200`, [name]);
        return rows.map((r) => this.toDto(r));
    }
    /** 小程序：按登录账号查本人订单（经线索 mp_user_id 关联，与留资手机号无关） */
    async listByMpUser(query) {
        const mpUserId = String(query.mpUserId || '').trim();
        if (!mpUserId) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '用户无效');
        }
        const page = Math.max(1, Number(query.page || 1));
        const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
        const where = ['l.mp_user_id = ?'];
        const params = [mpUserId];
        const tab = query.tab || 'all';
        if (tab === 'pending') {
            where.push(`o.status = 'pending_install'`);
        }
        else if (tab === 'installed') {
            where.push(`o.status IN ('fulfilling','done')`);
        }
        const whereSql = `WHERE ${where.join(' AND ')}`;
        const fromSql = `FROM lease_order o
       INNER JOIN lead_intent l ON l.id = o.lead_id`;
        const countRows = await this.mysqlService.query(`SELECT COUNT(DISTINCT o.id) AS total
       ${fromSql}
       ${whereSql}`, params);
        const total = Number(countRows[0]?.total || 0);
        const rows = await this.mysqlService.query(`SELECT o.*, l.devices_json
       ${fromSql}
       ${whereSql}
       ORDER BY o.updated_at DESC
       LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]);
        const list = await this.enrichMpOrderList(rows);
        return {
            list,
            total,
            page,
            pageSize,
        };
    }
    /** 小程序详情：校验订单归属当前登录账号 */
    async getByIdForMpUser(id, mpUserId) {
        const userId = String(mpUserId || '').trim();
        if (!userId) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '用户无效');
        }
        const key = String(id || '').trim();
        if (!key) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '订单不存在');
        }
        const rows = await this.mysqlService.query(`SELECT o.*, l.devices_json
       FROM lease_order o
       INNER JOIN lead_intent l ON l.id = o.lead_id
       WHERE (o.id = ? OR o.code = ?) AND l.mp_user_id = ?
       LIMIT 1`, [key, key, userId]);
        if (!rows.length) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '订单不存在');
        }
        const pub = this.toMpPublic(rows[0], true);
        const devices = await this.resolveOrderDevices(rows[0].devices_json, rows[0].device_summary);
        pub.devices = devices;
        pub.deviceCoverUrl = devices[0]?.coverUrl || null;
        pub.contractUrl = await this.uploadService.resolveUrl(rows[0].contract_key, pub.contractUrl);
        pub.installProofUrl = await this.uploadService.resolveUrl(rows[0].install_proof_key, pub.installProofUrl);
        if (pub.salesName) {
            const sales = await this.mysqlService.query(`SELECT phone FROM sales_person WHERE name = ? LIMIT 1`, [pub.salesName]);
            if (sales.length && sales[0].phone) {
                pub.salesPhone = String(sales[0].phone);
            }
        }
        return pub;
    }
    async create(input) {
        const customerName = String(input.customerName || '').trim();
        if (!customerName) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写客户名称');
        }
        const deviceSummary = String(input.deviceSummary || '').trim();
        if (!deviceSummary) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写设备摘要');
        }
        const salesName = String(input.salesName || '').trim();
        if (!salesName) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请选择商务人员');
        }
        const sales = await this.mysqlService.query(`SELECT id, name, status FROM sales_person WHERE name = ? LIMIT 1`, [salesName]);
        if (!sales.length) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '商务人员不存在，请先在商务列表录入');
        }
        if (Number(sales[0].status) !== 1) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '该商务人员已停用');
        }
        let monthlyRent = null;
        if (input.monthlyRent != null && input.monthlyRent !== '') {
            monthlyRent = Number(input.monthlyRent);
            if (!Number.isFinite(monthlyRent) || monthlyRent < 0) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '确认月租不合法');
            }
        }
        let leaseMonths = null;
        if (input.leaseMonths != null && input.leaseMonths !== '') {
            leaseMonths = Number(input.leaseMonths);
            if (!Number.isFinite(leaseMonths) || leaseMonths < 1) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '租期不合法');
            }
        }
        const signedAt = formatDateOnly(input.signedAt);
        const contractNo = String(input.contractNo || '').trim() ||
            `CT-${ymd()}-${(0, crypto_1.randomDigits)(4)}`;
        const orderCode = await this.nextOrderCode();
        const orderId = (0, crypto_1.newId)('ord');
        const customerId = await this.ensureCustomer({
            customerId: input.customerId,
            customerName,
            contactName: input.contactName,
            phone: input.phone,
            city: input.city,
        });
        await this.mysqlService.execute(`INSERT INTO lease_order
        (id, code, customer_id, customer_name, device_summary, sales_name, signed_at, status, lead_id,
         contract_no, monthly_rent, lease_months, contract_url, contract_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_install', ?, ?, ?, ?, ?, ?)`, [
            orderId,
            orderCode,
            customerId,
            customerName,
            deviceSummary.slice(0, 240),
            salesName,
            signedAt,
            input.leadId || null,
            contractNo,
            monthlyRent,
            leaseMonths,
            input.contractUrl || null,
            input.contractKey || null,
        ]);
        await this.mpMessageService.notifyOrderSigned(orderId, orderCode);
        return this.getById(orderId);
    }
    async getById(id) {
        const rows = await this.mysqlService.query(`SELECT * FROM lease_order WHERE id = ? LIMIT 1`, [id]);
        if (!rows.length)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '订单不存在');
        const dto = this.toDto(rows[0]);
        if (dto.customerId) {
            const customers = await this.mysqlService.query(`SELECT contact_name, phone, city FROM customer WHERE id = ? LIMIT 1`, [dto.customerId]);
            if (customers.length) {
                dto.customerContactName = customers[0].contact_name || null;
                dto.customerPhone = customers[0].phone || null;
                dto.customerCity = customers[0].city || null;
            }
        }
        if (dto.leadId) {
            const leads = await this.mysqlService.query(`SELECT code FROM lead_intent WHERE id = ? LIMIT 1`, [dto.leadId]);
            if (leads.length) {
                dto.leadCode = leads[0].code;
                dto.createSource = 'contract';
                dto.createSourceLabel = '合同签约转化';
            }
        }
        else {
            dto.createSource = 'manual';
            dto.createSourceLabel = '手工录入';
        }
        dto.contractUrl = await this.uploadService.resolveUrl(dto.contractKey, dto.contractUrl);
        dto.installProofUrl = await this.uploadService.resolveUrl(dto.installProofKey, dto.installProofUrl);
        return dto;
    }
    async bindSales(id, salesName) {
        const name = String(salesName || '').trim();
        if (!name) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请选择商务人员');
        }
        const sales = await this.mysqlService.query(`SELECT id, name, status FROM sales_person WHERE name = ? LIMIT 1`, [name]);
        if (!sales.length) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '商务人员不存在，请先在商务列表录入');
        }
        if (Number(sales[0].status) !== 1) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '该商务人员已停用');
        }
        const current = await this.getById(id);
        if (current.status === 'cancelled') {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '已取消订单不可关联商务');
        }
        await this.mysqlService.execute(`UPDATE lease_order SET sales_name = ?, updated_at = NOW() WHERE id = ?`, [name, id]);
        return this.getById(id);
    }
    async submitProof(id, input) {
        const current = await this.getById(id);
        if (current.status === 'cancelled') {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '已取消订单不可上传装机凭证');
        }
        if (current.status === 'fulfilling' || current.status === 'done') {
            // 幂等：已装机直接返回
            return current;
        }
        if (current.status !== 'pending_install') {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '当前状态不可上传装机凭证');
        }
        const proofUrl = String(input.proofUrl || '').trim();
        if (!proofUrl) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请上传装机凭证文件');
        }
        const installQty = Number(input.installQty);
        if (!Number.isFinite(installQty) || installQty < 1) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '装机数量不合法');
        }
        const installedAt = formatDateOnly(input.installedAt);
        await this.mysqlService.execute(`UPDATE lease_order SET
         install_proof_url = ?,
         install_proof_key = ?,
         install_qty = ?,
         installed_at = ?,
         status = 'fulfilling',
         updated_at = NOW()
       WHERE id = ?`, [
            proofUrl,
            input.proofKey || null,
            installQty,
            installedAt,
            id,
        ]);
        await this.mpMessageService.notifyOrderInstalled(id, current.code, installQty);
        return this.getById(id);
    }
    async setStatus(id, status) {
        if (status !== 'cancelled' && status !== 'done') {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请通过「上传装机凭证」推进装机状态；此处仅支持取消或完成');
        }
        if (!STATUS_LABEL[status]) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '订单状态不合法');
        }
        const current = await this.getById(id);
        if (current.status === 'cancelled' && status !== 'cancelled') {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '已取消订单不可变更状态');
        }
        await this.mysqlService.execute(`UPDATE lease_order SET status = ?, updated_at = NOW() WHERE id = ?`, [status, id]);
        if (status === 'cancelled' && current.status !== 'cancelled') {
            await this.mpMessageService.notifyOrderCancelled(id, current.code);
        }
        else if (status === 'done' && current.status !== 'done') {
            await this.mpMessageService.notifyOrderDone(id, current.code);
        }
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
    async ensureCustomer(input) {
        if (input.customerId) {
            const exist = await this.mysqlService.query(`SELECT id FROM customer WHERE id = ? LIMIT 1`, [input.customerId]);
            if (!exist.length) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '关联客户不存在');
            }
            await this.mysqlService.execute(`UPDATE customer SET
           name = COALESCE(?, name),
           contact_name = COALESCE(?, contact_name),
           phone = COALESCE(?, phone),
           city = COALESCE(?, city),
           type = 'contract',
           last_active_at = NOW(),
           updated_at = NOW()
         WHERE id = ?`, [
                input.customerName || null,
                input.contactName || null,
                input.phone || null,
                input.city || null,
                input.customerId,
            ]);
            return input.customerId;
        }
        const phone = String(input.phone || '').trim();
        if (phone) {
            const byPhone = await this.mysqlService.query(`SELECT id FROM customer WHERE phone = ? LIMIT 1`, [phone]);
            if (byPhone.length) {
                await this.mysqlService.execute(`UPDATE customer SET
             type = 'contract',
             name = ?,
             contact_name = COALESCE(?, contact_name),
             city = COALESCE(?, city),
             last_active_at = NOW(),
             updated_at = NOW()
           WHERE id = ?`, [
                    input.customerName,
                    input.contactName || null,
                    input.city || null,
                    byPhone[0].id,
                ]);
                return byPhone[0].id;
            }
        }
        const id = (0, crypto_1.newId)('cust');
        await this.mysqlService.execute(`INSERT INTO customer (id, name, type, contact_name, phone, city, last_active_at)
       VALUES (?, ?, 'contract', ?, ?, ?, NOW())`, [
            id,
            input.customerName,
            input.contactName || null,
            phone || null,
            input.city || null,
        ]);
        return id;
    }
    toDto(r) {
        const status = r.status;
        return {
            id: r.id,
            code: r.code,
            customerId: r.customer_id,
            customerName: r.customer_name,
            customerContactName: undefined,
            customerPhone: undefined,
            customerCity: undefined,
            deviceSummary: r.device_summary,
            salesName: r.sales_name,
            signedAt: r.signed_at,
            status,
            statusLabel: STATUS_LABEL[status] || r.status,
            leadId: r.lead_id,
            leadCode: undefined,
            createSource: undefined,
            createSourceLabel: undefined,
            contractNo: r.contract_no ?? null,
            monthlyRent: r.monthly_rent == null ? null : Number(r.monthly_rent),
            leaseMonths: r.lease_months ?? null,
            contractUrl: r.contract_url ?? null,
            contractKey: r.contract_key ?? null,
            installProofUrl: r.install_proof_url ?? null,
            installProofKey: r.install_proof_key ?? null,
            installQty: r.install_qty ?? null,
            installedAt: r.installed_at ?? null,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    /** 小程序公开字段：不含客户明文手机号 */
    parseDevicesFromLeadJson(raw) {
        let list = [];
        if (Array.isArray(raw))
            list = raw;
        else if (typeof raw === 'string') {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed))
                    list = parsed;
            }
            catch {
                /* ignore */
            }
        }
        return list
            .map((item) => {
            const row = item;
            const name = String(row.name || '').trim();
            if (!name)
                return null;
            return {
                name,
                qty: Math.max(1, Number(row.qty) || 1),
                monthlyRent: row.monthlyRent == null ? null : Number(row.monthlyRent),
            };
        })
            .filter(Boolean);
    }
    parseDevicesFromSummary(summary) {
        const raw = String(summary || '').trim();
        if (!raw)
            return [{ name: '租赁设备', qty: 1 }];
        return raw
            .split(/[、,]/)
            .map((part) => {
            const text = part.trim();
            if (!text)
                return null;
            const m = text.match(/^(.+?)\s*[×x]\s*(\d+)$/i);
            if (m) {
                return {
                    name: m[1].trim(),
                    qty: Math.max(1, Number(m[2]) || 1),
                };
            }
            return { name: text, qty: 1 };
        })
            .filter(Boolean);
    }
    resolveDeviceItems(devicesJson, summary) {
        const fromLead = this.parseDevicesFromLeadJson(devicesJson);
        if (fromLead.length)
            return fromLead;
        return this.parseDevicesFromSummary(summary);
    }
    async normalizeDeviceCoverUrl(coverKey, coverUrl) {
        const resolved = await this.uploadService.resolveUrl(coverKey || null, coverUrl || null);
        if (resolved)
            return resolved;
        const raw = String(coverUrl || '').trim();
        if (raw.startsWith('/assets/') || raw.startsWith('assets/')) {
            return raw.startsWith('/') ? raw : `/${raw}`;
        }
        return null;
    }
    /** 按设备型号名批量解析封面 URL */
    async resolveDeviceCoverMapByNames(names) {
        const unique = [...new Set(names.map((n) => String(n || '').trim()).filter(Boolean))];
        const map = new Map();
        if (!unique.length)
            return map;
        const placeholders = unique.map(() => '?').join(',');
        const rows = await this.mysqlService.query(`SELECT name, cover_key, cover_url FROM device WHERE status = 1 AND name IN (${placeholders})`, unique);
        for (const r of rows) {
            const url = await this.normalizeDeviceCoverUrl(r.cover_key, r.cover_url);
            if (url)
                map.set(String(r.name), url);
        }
        const missing = unique.filter((n) => !map.has(n));
        for (const name of missing) {
            const fuzzy = await this.mysqlService.query(`SELECT name, cover_key, cover_url FROM device
         WHERE status = 1 AND (name LIKE ? OR name LIKE ?)
         ORDER BY CHAR_LENGTH(name) ASC
         LIMIT 1`, [`%${name}%`, `${name}%`]);
            if (!fuzzy.length)
                continue;
            const url = await this.normalizeDeviceCoverUrl(fuzzy[0].cover_key, fuzzy[0].cover_url);
            if (url)
                map.set(name, url);
        }
        return map;
    }
    async resolveOrderDevices(devicesJson, summary) {
        const items = this.resolveDeviceItems(devicesJson, summary);
        const coverMap = await this.resolveDeviceCoverMapByNames(items.map((d) => d.name));
        return items.map((d) => ({
            ...d,
            coverUrl: coverMap.get(d.name) || null,
        }));
    }
    async enrichMpOrderList(rows) {
        const allItems = rows.flatMap((r) => this.resolveDeviceItems(r.devices_json, r.device_summary));
        const coverMap = await this.resolveDeviceCoverMapByNames(allItems.map((d) => d.name));
        return rows.map((r) => {
            const item = this.toMpPublic(r);
            const devices = this.resolveDeviceItems(r.devices_json, r.device_summary).map((d) => ({
                ...d,
                coverUrl: coverMap.get(d.name) || null,
            }));
            item.devices = devices;
            item.deviceCoverUrl = devices[0]?.coverUrl || null;
            return item;
        });
    }
    toMpPublic(r, withDetail = false) {
        const status = r.status;
        const base = {
            id: r.id,
            code: r.code,
            status,
            statusLabel: STATUS_LABEL[status] || r.status,
            deviceSummary: r.device_summary || '',
            monthlyRent: r.monthly_rent == null ? null : Number(r.monthly_rent),
            leaseMonths: r.lease_months ?? null,
            signedAt: r.signed_at,
            createdAt: r.created_at,
        };
        if (withDetail) {
            base.contractNo = r.contract_no ?? null;
            base.contractUrl = r.contract_url ?? null;
            base.contractKey = r.contract_key ?? null;
            base.installProofUrl = r.install_proof_url ?? null;
            base.installProofKey = r.install_proof_key ?? null;
            base.installQty = r.install_qty ?? null;
            base.installedAt = r.installed_at ?? null;
            base.salesName = r.sales_name ?? null;
        }
        return base;
    }
};
exports.OrderService = OrderService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], OrderService.prototype, "mysqlService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", upload_service_1.UploadService)
], OrderService.prototype, "uploadService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mp_message_service_1.MpMessageService)
], OrderService.prototype, "mpMessageService", void 0);
exports.OrderService = OrderService = __decorate([
    (0, core_1.Provide)()
], OrderService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoib3JkZXIuc2VydmljZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3NyYy9zZXJ2aWNlL29yZGVyLnNlcnZpY2UudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7O0FBQUEseUNBQWlEO0FBRWpELG1EQUErQztBQUMvQyxxREFBaUQ7QUFDakQsNkRBQXdEO0FBQ3hELG1EQUErQztBQUMvQyx1REFBa0Q7QUFDbEQsNkNBQXVEO0FBMEN2RCxNQUFNLFlBQVksR0FBZ0M7SUFDaEQsZUFBZSxFQUFFLEtBQUs7SUFDdEIsVUFBVSxFQUFFLEtBQUs7SUFDakIsSUFBSSxFQUFFLEtBQUs7SUFDWCxTQUFTLEVBQUUsS0FBSztDQUNqQixDQUFDO0FBRUYsU0FBUyxjQUFjLENBQUMsS0FBNEI7SUFDbEQsSUFBSSxDQUFDLEtBQUs7UUFBRSxPQUFPLElBQUksSUFBSSxFQUFFLENBQUMsV0FBVyxFQUFFLENBQUMsS0FBSyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsQ0FBQztJQUN6RCxJQUFJLE9BQU8sS0FBSyxLQUFLLFFBQVE7UUFBRSxPQUFPLEtBQUssQ0FBQyxLQUFLLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQyxDQUFDO0lBQ3pELE9BQU8sS0FBSyxDQUFDLFdBQVcsRUFBRSxDQUFDLEtBQUssQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLENBQUM7QUFDMUMsQ0FBQztBQUVELFNBQVMsR0FBRyxDQUFDLENBQUMsR0FBRyxJQUFJLElBQUksRUFBRTtJQUN6QixNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsV0FBVyxFQUFFLENBQUM7SUFDMUIsTUFBTSxDQUFDLEdBQUcsTUFBTSxDQUFDLENBQUMsQ0FBQyxRQUFRLEVBQUUsR0FBRyxDQUFDLENBQUMsQ0FBQyxRQUFRLENBQUMsQ0FBQyxFQUFFLEdBQUcsQ0FBQyxDQUFDO0lBQ3BELE1BQU0sR0FBRyxHQUFHLE1BQU0sQ0FBQyxDQUFDLENBQUMsT0FBTyxFQUFFLENBQUMsQ0FBQyxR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