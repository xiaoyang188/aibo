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
exports.CustomerService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const crypto_1 = require("../common/crypto");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const TYPE_LABEL = {
    contract: '签约客户',
    mp_user: '小程序用户',
};
const ORDER_STATUS_LABEL = {
    pending_install: '待装机',
    fulfilling: '已装机',
    done: '已完成',
    cancelled: '已取消',
};
let CustomerService = class CustomerService {
    mysqlService;
    async list(query) {
        const page = Math.max(1, Number(query.page || 1));
        const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 20)));
        const where = [];
        const params = [];
        if (query.type && TYPE_LABEL[query.type]) {
            where.push('c.type = ?');
            params.push(query.type);
        }
        if (query.keyword?.trim()) {
            const kw = `%${query.keyword.trim()}%`;
            where.push('(c.name LIKE ? OR c.contact_name LIKE ? OR c.phone LIKE ? OR c.city LIKE ?)');
            params.push(kw, kw, kw, kw);
        }
        const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
        const countRows = await this.mysqlService.query(`SELECT COUNT(1) AS total FROM customer c ${whereSql}`, params);
        const total = Number(countRows[0]?.total || 0);
        const rows = await this.mysqlService.query(`SELECT c.*,
        (SELECT COUNT(1) FROM lease_order o WHERE o.customer_id = c.id) AS order_count
       FROM customer c
       ${whereSql}
       ORDER BY c.updated_at DESC
       LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]);
        return {
            list: rows.map((r) => this.toDto(r)),
            total,
            page,
            pageSize,
        };
    }
    async getById(id) {
        const rows = await this.mysqlService.query(`SELECT c.*,
        (SELECT COUNT(1) FROM lease_order o WHERE o.customer_id = c.id) AS order_count
       FROM customer c
       WHERE c.id = ? LIMIT 1`, [id]);
        if (!rows.length)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '客户不存在');
        const dto = this.toDto(rows[0]);
        const orders = await this.mysqlService.query(`SELECT id, code, device_summary, sales_name, signed_at, status, monthly_rent
       FROM lease_order
       WHERE customer_id = ?
       ORDER BY updated_at DESC
       LIMIT 50`, [id]);
        dto.orders = orders.map((o) => ({
            id: o.id,
            code: o.code,
            deviceSummary: o.device_summary,
            salesName: o.sales_name,
            signedAt: o.signed_at,
            status: o.status,
            statusLabel: ORDER_STATUS_LABEL[o.status] || o.status,
            monthlyRent: o.monthly_rent == null ? null : Number(o.monthly_rent),
        }));
        return dto;
    }
    async update(id, input) {
        await this.getById(id);
        const fields = [];
        const params = [];
        if (input.name !== undefined) {
            const name = String(input.name || '').trim();
            if (!name)
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '客户名称不能为空');
            fields.push('name = ?');
            params.push(name);
        }
        if (input.contactName !== undefined) {
            fields.push('contact_name = ?');
            params.push(input.contactName?.trim() || null);
        }
        if (input.phone !== undefined) {
            const phone = String(input.phone || '').trim();
            if (phone && !(0, crypto_1.isMobilePhone)(phone)) {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '请填写正确手机号');
            }
            fields.push('phone = ?');
            params.push(phone || null);
        }
        if (input.city !== undefined) {
            fields.push('city = ?');
            params.push(input.city?.trim() || null);
        }
        if (!fields.length)
            return this.getById(id);
        params.push(id);
        await this.mysqlService.execute(`UPDATE customer SET ${fields.join(', ')}, last_active_at = NOW(), updated_at = NOW() WHERE id = ?`, params);
        return this.getById(id);
    }
    toDto(r) {
        const type = r.type;
        return {
            id: r.id,
            name: r.name,
            type,
            typeLabel: TYPE_LABEL[type] || r.type,
            contactName: r.contact_name,
            phone: r.phone,
            city: r.city,
            orderCount: Number(r.order_count || 0),
            lastActiveAt: r.last_active_at,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
            orders: undefined,
        };
    }
};
exports.CustomerService = CustomerService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], CustomerService.prototype, "mysqlService", void 0);
exports.CustomerService = CustomerService = __decorate([
    (0, core_1.Provide)()
], CustomerService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY3VzdG9tZXIuc2VydmljZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3NyYy9zZXJ2aWNlL2N1c3RvbWVyLnNlcnZpY2UudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7O0FBQUEseUNBQWlEO0FBRWpELG1EQUErQztBQUMvQyw2Q0FBaUQ7QUFDakQsbURBQStDO0FBQy9DLHVEQUFrRDtBQTJCbEQsTUFBTSxVQUFVLEdBQWlDO0lBQy9DLFFBQVEsRUFBRSxNQUFNO0lBQ2hCLE9BQU8sRUFBRSxPQUFPO0NBQ2pCLENBQUM7QUFFRixNQUFNLGtCQUFrQixHQUEyQjtJQUNqRCxlQUFlLEVBQUUsS0FBSztJQUN0QixVQUFVLEVBQUUsS0FBSztJQUNqQixJQUFJLEVBQUUsS0FBSztJQUNYLFNBQVMsRUFBRSxLQUFLO0NBQ2pCLENBQUM7QUFHSyxJQUFNLGVBQWUsR0FBckIsTUFBTSxlQUFlO0lBRTFCLFlBQVksQ0FBZTtJQUUzQixLQUFLLENBQUMsSUFBSSxDQUFDLEtBS1Y7UUFDQyxNQUFNLElBQUksR0FBRyxJQUFJLENBQUMsR0FBRyxDQUFDLENBQUMsRUFBRSxNQUFNLENBQUMsS0FBSyxDQUFDLElBQUksSUFBSSxDQUFDLENBQUMsQ0FBQyxDQUFDO1FBQ2xELE1BQU0sUUFBUSxHQUFHLElBQUksQ0FBQyxHQUFHLENBQUMsR0FBRyxFQUFFLElBQUksQ0FBQyxHQUFHLENBQUMsQ0FBQyxFQUFFLE1BQU0sQ0FBQyxLQUFLLENBQUMsUUFBUSxJQUFJLEVBQUUsQ0FBQyxDQUFDLENBQUMsQ0FBQztRQUMxRSxNQUFNLEtBQUssR0FBYSxFQUFFLENBQUM7UUFDM0IsTUFBTSxNQUFNLEdBQVUsRUFBRSxDQUFDO1FBQ3pCLElBQUksS0FBSyxDQUFDLElBQUksSUFBSSxVQUFVLENBQUMsS0FBSyxDQUFDLElBQW9CLENBQUMsRUFBRSxDQUFDO1lBQ3pELEtBQUssQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLENBQUM7WUFDekIsTUFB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