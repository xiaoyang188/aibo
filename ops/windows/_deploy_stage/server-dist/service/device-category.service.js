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
exports.DeviceCategoryService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
let DeviceCategoryService = class DeviceCategoryService {
    mysqlService;
    async list(query) {
        const includeDisabled = query?.includeDisabled !== false;
        const where = [];
        const params = [];
        if (!includeDisabled) {
            where.push('c.status = 1');
        }
        if (query?.keyword?.trim()) {
            where.push('c.name LIKE ?');
            params.push(`%${query.keyword.trim()}%`);
        }
        const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
        const rows = await this.mysqlService.query(`SELECT c.id, c.name, c.sort, c.status, c.created_at, c.updated_at,
              COUNT(d.id) AS device_count
       FROM device_category c
       LEFT JOIN device d ON d.category_id = c.id
       ${whereSql}
       GROUP BY c.id, c.name, c.sort, c.status, c.created_at, c.updated_at
       ORDER BY c.sort ASC, c.created_at ASC`, params);
        return rows.map((r) => ({
            ...this.toDto(r),
            deviceCount: Number(r.device_count || 0),
        }));
    }
    async create(input) {
        const name = (input.name || '').trim();
        if (!name)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '分类名称不能为空');
        const id = (0, crypto_1.newId)('dcat');
        try {
            await this.mysqlService.execute(`INSERT INTO device_category (id, name, sort, status) VALUES (?, ?, ?, ?)`, [id, name, Number(input.sort ?? 0), input.status === 0 ? 0 : 1]);
        }
        catch (err) {
            if (err?.code === 'ER_DUP_ENTRY') {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '分类名称已存在');
            }
            throw err;
        }
        return this.getById(id);
    }
    async update(id, input) {
        await this.getById(id);
        const fields = [];
        const params = [];
        if (input.name != null) {
            const name = input.name.trim();
            if (!name)
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '分类名称不能为空');
            fields.push('name = ?');
            params.push(name);
        }
        if (input.sort != null) {
            fields.push('sort = ?');
            params.push(Number(input.sort));
        }
        if (input.status != null) {
            fields.push('status = ?');
            params.push(input.status === 0 ? 0 : 1);
        }
        if (!fields.length)
            return this.getById(id);
        params.push(id);
        try {
            await this.mysqlService.execute(`UPDATE device_category SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, params);
        }
        catch (err) {
            if (err?.code === 'ER_DUP_ENTRY') {
                throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '分类名称已存在');
            }
            throw err;
        }
        return this.getById(id);
    }
    async getById(id) {
        const rows = await this.mysqlService.query(`SELECT id, name, sort, status, created_at, updated_at
       FROM device_category WHERE id = ? LIMIT 1`, [id]);
        if (!rows.length)
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '分类不存在');
        return this.toDto(rows[0]);
    }
    async delete(id) {
        await this.getById(id);
        const rows = await this.mysqlService.query(`SELECT COUNT(1) AS cnt FROM device WHERE category_id = ?`, [id]);
        if (Number(rows[0]?.cnt || 0) > 0) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '该分类下仍有设备，无法删除');
        }
        await this.mysqlService.execute(`DELETE FROM device_category WHERE id = ?`, [id]);
    }
    toDto(r) {
        return {
            id: r.id,
            name: r.name,
            sort: r.sort,
            status: r.status,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
};
exports.DeviceCategoryService = DeviceCategoryService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], DeviceCategoryService.prototype, "mysqlService", void 0);
exports.DeviceCategoryService = DeviceCategoryService = __decorate([
    (0, core_1.Provide)()
], DeviceCategoryService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZGV2aWNlLWNhdGVnb3J5LnNlcnZpY2UuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvc2VydmljZS9kZXZpY2UtY2F0ZWdvcnkuc2VydmljZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7QUFBQSx5Q0FBaUQ7QUFFakQsbURBQStDO0FBQy9DLG1EQUErQztBQUMvQyx1REFBa0Q7QUFDbEQsNkNBQXlDO0FBWWxDLElBQU0scUJBQXFCLEdBQTNCLE1BQU0scUJBQXFCO0lBRWhDLFlBQVksQ0FBZTtJQUUzQixLQUFLLENBQUMsSUFBSSxDQUFDLEtBR1Y7UUFDQyxNQUFNLGVBQWUsR0FBRyxLQUFLLEVBQUUsZUFBZSxLQUFLLEtBQUssQ0FBQztRQUN6RCxNQUFNLEtBQUssR0FBYSxFQUFFLENBQUM7UUFDM0IsTUFBTSxNQUFNLEdBQVUsRUFBRSxDQUFDO1FBRXpCLElBQUksQ0FBQyxlQUFlLEVBQUUsQ0FBQztZQUNyQixLQUFLLENBQUMsSUFBSSxDQUFDLGNBQWMsQ0FBQyxDQUFDO1FBQzdCLENBQUM7UUFDRCxJQUFJLEtBQUssRUFBRSxPQUFPLEVBQUUsSUFBSSxFQUFFLEVBQUUsQ0FBQztZQUMzQixLQUFLLENBQUMsSUFBSSxDQUFDLGVBQWUsQ0FBQyxDQUFDO1lBQzVCLE1BQU0sQ0FBQyxJQUFJLENBQUMsSUFBSSxLQUFLLENBQUMsT0FBTyxDQUFDLElBQUksRUFBRSxHQUFHLENBQUMsQ0FBQztRQUMzQyxDQUFDO1FBQ0QsTUFBTSxRQUFRLEdBQUcsS0FBSyxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsU0FBUyxLQUFLLENBQUMsSUFBSSxDQUFDLE9BQU8sQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQztRQUVwRSxNQUFNLElBQUksR0FBRyxNQUFNLElBQUksQ0FBQyxZQUFZLENBQUMsS0FBSyxDQUd4Qzs7OztTQUlHLFFBQVE7OzZDQUU0QixFQUN2QyxNQUFNLENBQ1AsQ0FBQztRQUNGLE9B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