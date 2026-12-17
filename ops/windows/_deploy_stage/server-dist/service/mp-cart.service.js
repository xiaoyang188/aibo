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
exports.MpCartService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const upload_service_1 = require("./upload.service");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
let MpCartService = class MpCartService {
    mysqlService;
    uploadService;
    async list(userId) {
        const rows = await this.mysqlService.query(`SELECT c.device_id AS id, c.qty, c.checked,
              d.name, d.monthly_rent, d.cover_url, d.cover_key, d.status,
              cat.name AS category_name
       FROM mp_cart_item c
       INNER JOIN device d ON d.id = c.device_id
       LEFT JOIN device_category cat ON cat.id = d.category_id
       WHERE c.user_id = ?
       ORDER BY c.updated_at DESC, c.created_at DESC`, [userId]);
        // 下架设备从清单剔除
        const offlineIds = rows.filter((r) => Number(r.status) !== 1).map((r) => String(r.id));
        if (offlineIds.length) {
            await this.clearByIds(userId, offlineIds);
        }
        return {
            list: await Promise.all(rows
                .filter((r) => Number(r.status) === 1)
                .map((r) => this.toView(r))),
        };
    }
    async add(userId, deviceId) {
        const device = await this.requireOnSaleDevice(deviceId);
        const existing = await this.mysqlService.query(`SELECT id, qty FROM mp_cart_item WHERE user_id = ? AND device_id = ? LIMIT 1`, [userId, deviceId]);
        if (existing.length) {
            const nextQty = Math.min(999, Math.max(1, Number(existing[0].qty) || 1) + 1);
            await this.mysqlService.query(`UPDATE mp_cart_item SET qty = ?, checked = 1 WHERE id = ?`, [nextQty, existing[0].id]);
        }
        else {
            await this.mysqlService.query(`INSERT INTO mp_cart_item (id, user_id, device_id, qty, checked)
         VALUES (?, ?, ?, 1, 1)`, [(0, crypto_1.newId)('cart'), userId, deviceId]);
        }
        const { list } = await this.list(userId);
        const item = list.find((x) => x.id === deviceId);
        if (!item) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.INTERNAL, '加入清单失败');
        }
        // 用最新设备信息返回（list 已含）
        return {
            ...item,
            name: device.name,
            categoryName: device.categoryName,
            monthlyRent: device.monthlyRent,
            coverUrl: device.coverUrl,
        };
    }
    async update(userId, deviceId, patch) {
        await this.requireCartRow(userId, deviceId);
        const sets = [];
        const params = [];
        if (patch.qty != null) {
            const qty = Math.max(1, Math.min(999, Number(patch.qty) || 1));
            sets.push('qty = ?');
            params.push(qty);
        }
        if (patch.checked != null) {
            sets.push('checked = ?');
            params.push(patch.checked ? 1 : 0);
        }
        if (!sets.length) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.VALIDATION, '无有效更新字段');
        }
        params.push(userId, deviceId);
        await this.mysqlService.query(`UPDATE mp_cart_item SET ${sets.join(', ')} WHERE user_id = ? AND device_id = ?`, params);
        const { list } = await this.list(userId);
        const item = list.find((x) => x.id === deviceId);
        if (!item) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '清单项不存在');
        }
        return item;
    }
    async setAllChecked(userId, checked) {
        await this.mysqlService.query(`UPDATE mp_cart_item SET checked = ? WHERE user_id = ?`, [checked ? 1 : 0, userId]);
    }
    async remove(userId, deviceId) {
        const result = await this.mysqlService.execute(`DELETE FROM mp_cart_item WHERE user_id = ? AND device_id = ?`, [userId, deviceId]);
        if (!result.affectedRows) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '清单项不存在');
        }
    }
    async clearByIds(userId, deviceIds) {
        const ids = (deviceIds || []).map((x) => String(x || '').trim()).filter(Boolean);
        if (!ids.length)
            return;
        const placeholders = ids.map(() => '?').join(',');
        await this.mysqlService.query(`DELETE FROM mp_cart_item WHERE user_id = ? AND device_id IN (${placeholders})`, [userId, ...ids]);
    }
    /** 将本地残留清单合并进服务端（登录后一次性迁移） */
    async merge(userId, items) {
        for (const raw of items || []) {
            const deviceId = String(raw?.deviceId || '').trim();
            if (!deviceId)
                continue;
            try {
                await this.requireOnSaleDevice(deviceId);
            }
            catch {
                continue;
            }
            const qty = Math.max(1, Math.min(999, Number(raw.qty) || 1));
            const checked = raw.checked === false ? 0 : 1;
            const existing = await this.mysqlService.query(`SELECT id, qty FROM mp_cart_item WHERE user_id = ? AND device_id = ? LIMIT 1`, [userId, deviceId]);
            if (existing.length) {
                const nextQty = Math.min(999, Math.max(Number(existing[0].qty) || 1, qty));
                await this.mysqlService.query(`UPDATE mp_cart_item SET qty = ?, checked = ? WHERE id = ?`, [nextQty, checked, existing[0].id]);
            }
            else {
                await this.mysqlService.query(`INSERT INTO mp_cart_item (id, user_id, device_id, qty, checked)
           VALUES (?, ?, ?, ?, ?)`, [(0, crypto_1.newId)('cart'), userId, deviceId, qty, checked]);
            }
        }
        return this.list(userId);
    }
    async requireOnSaleDevice(deviceId) {
        const rows = await this.mysqlService.query(`SELECT d.id, d.name, d.monthly_rent, d.cover_url, d.cover_key, d.status,
              cat.name AS category_name
       FROM device d
       LEFT JOIN device_category cat ON cat.id = d.category_id
       WHERE d.id = ?
       LIMIT 1`, [deviceId]);
        if (!rows.length || Number(rows[0].status) !== 1) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '设备不存在或已下架');
        }
        return {
            id: String(rows[0].id),
            name: String(rows[0].name || ''),
            categoryName: String(rows[0].category_name || ''),
            monthlyRent: Number(rows[0].monthly_rent) || 0,
            coverUrl: (await this.uploadService.resolveUrl(rows[0].cover_key, rows[0].cover_url)) || '',
        };
    }
    async requireCartRow(userId, deviceId) {
        const rows = await this.mysqlService.query(`SELECT id FROM mp_cart_item WHERE user_id = ? AND device_id = ? LIMIT 1`, [userId, deviceId]);
        if (!rows.length) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '清单项不存在');
        }
    }
    async toView(r) {
        return {
            id: String(r.id),
            name: String(r.name || ''),
            categoryName: String(r.category_name || ''),
            monthlyRent: Number(r.monthly_rent) || 0,
            coverUrl: (await this.uploadService.resolveUrl(r.cover_key, r.cover_url)) || '',
            qty: Math.max(1, Number(r.qty) || 1),
            checked: Number(r.checked) !== 0,
        };
    }
};
exports.MpCartService = MpCartService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], MpCartService.prototype, "mysqlService", void 0);
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", upload_service_1.UploadService)
], MpCartService.prototype, "uploadService", void 0);
exports.MpCartService = MpCartService = __decorate([
    (0, core_1.Provide)()
], MpCartService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibXAtY2FydC5zZXJ2aWNlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3NlcnZpY2UvbXAtY2FydC5zZXJ2aWNlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7OztBQUFBLHlDQUFpRDtBQUVqRCxtREFBK0M7QUFDL0MscURBQWlEO0FBQ2pELG1EQUErQztBQUMvQyx1REFBa0Q7QUFDbEQsNkNBQXlDO0FBYWxDLElBQU0sYUFBYSxHQUFuQixNQUFNLGFBQWE7SUFFeEIsWUFBWSxDQUFlO0lBRzNCLGFBQWEsQ0FBZ0I7SUFFN0IsS0FBSyxDQUFDLElBQUksQ0FBQyxNQUFjO1FBQ3ZCLE1BQU0sSUFBSSxHQUFHLE1BQU0sSUFBSSxDQUFDLFlBQVksQ0FBQyxLQUFLLENBQ3hDOzs7Ozs7O3FEQU8rQyxFQUMvQyxDQUFDLE1BQU0sQ0FBQyxDQUNULENBQUM7UUFFRixZQUFZO1FBQ1osTUFBTSxVQUFVLEdBQUcsSUFBSSxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxNQUFNLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQztRQUN2RixJQUFJLFVBQVUsQ0FBQyxNQUFNLEVBQUUsQ0FBQztZQUN0QixNQUFNLElBQUksQ0FBQyxVQUFVLENBQUMsTUFBTSxFQUFFLFVBQVUsQ0FBQyxDQUFDO1FBQzVDLENBQUM7UUFFRCxPQUFPO1lBQ0wsSUFBSSxFQUFFLE1BQU0sT0FBTyxDQUFDLEdBQUcsQ0FDckIsSUFBSTtpQkFDRCxNQUFNLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxDQUFDO2lCQUNyQyxHQUFHLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRSxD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