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
exports.MpMessageService = void 0;
const core_1 = require("@midwayjs/core");
const mysql_service_1 = require("./mysql.service");
const biz_error_1 = require("../common/biz-error");
const error_codes_1 = require("../common/error-codes");
const crypto_1 = require("../common/crypto");
const CATEGORY_LABEL = {
    platform: '平台公告',
    system: '系统通知',
    order: '订单消息',
};
let MpMessageService = class MpMessageService {
    mysqlService;
    /** 小程序「我的订单」同源，并兼容未记 mp_user_id、仅留了手机号的签约单 */
    async userHasOrders(userId) {
        const viaLead = await this.mysqlService.query(`SELECT o.id
       FROM lease_order o
       INNER JOIN lead_intent l ON l.id = o.lead_id
       WHERE l.mp_user_id = ?
       LIMIT 1`, [userId]);
        if (viaLead.length)
            return true;
        const users = await this.mysqlService.query(`SELECT phone_cipher FROM mp_user WHERE id = ? LIMIT 1`, [userId]);
        const cipher = String(users[0]?.phone_cipher || '');
        if (!cipher)
            return false;
        let phone = '';
        try {
            phone = (0, crypto_1.decryptPhone)(cipher).trim();
        }
        catch {
            return false;
        }
        if (!phone)
            return false;
        const viaPhone = await this.mysqlService.query(`SELECT o.id
       FROM lease_order o
       LEFT JOIN lead_intent l ON l.id = o.lead_id
       LEFT JOIN customer c ON c.id = o.customer_id
       WHERE l.phone = ? OR c.phone = ?
       LIMIT 1`, [phone, phone]);
        return viaPhone.length > 0;
    }
    /** 用户可见的广播 + 本人定向消息 */
    audienceSql(hasOrders, userId) {
        return {
            clause: `(
        m.audience = 'all'
        OR (m.audience = 'order_users' AND ? = 1)
        OR (m.audience = 'user' AND m.target_user_id = ?)
      )`,
            params: [hasOrders ? 1 : 0, userId],
        };
    }
    canAccessMessage(m, userId, hasOrders) {
        if (m.audience === 'all')
            return true;
        if (m.audience === 'order_users')
            return hasOrders;
        if (m.audience === 'user')
            return m.target_user_id === userId;
        return false;
    }
    async list(query) {
        const page = Math.max(1, Number(query.page || 1));
        const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
        const hasOrders = await this.userHasOrders(query.userId);
        const where = [`m.status = 'sent'`, `(u.deleted_at IS NULL)`];
        const params = [];
        const audience = this.audienceSql(hasOrders, query.userId);
        where.push(audience.clause);
        params.push(...audience.params);
        const category = String(query.category || '').trim();
        if (['platform', 'system', 'order'].includes(category)) {
            where.push(`m.category = ?`);
            params.push(category);
        }
        const whereSql = `WHERE ${where.join(' AND ')}`;
        const joinSql = `FROM inbox_message m
      LEFT JOIN inbox_message_user u
        ON u.message_id = m.id AND u.user_id = ?`;
        const countParams = [query.userId, ...params];
        const countRows = await this.mysqlService.query(`SELECT COUNT(1) AS total ${joinSql} ${whereSql}`, countParams);
        const total = Number(countRows[0]?.total || 0);
        const listParams = [
            query.userId,
            ...params,
            pageSize,
            (page - 1) * pageSize,
        ];
        const rows = await this.mysqlService.query(`SELECT m.id, m.title, m.category, m.audience, m.sent_at, m.created_at,
              m.ref_type, m.ref_id, u.read_at
       ${joinSql}
       ${whereSql}
       ORDER BY m.sent_at DESC, m.created_at DESC
       LIMIT ? OFFSET ?`, listParams);
        return {
            list: rows.map((r) => ({
                id: r.id,
                title: r.title,
                category: r.category || 'platform',
                categoryLabel: CATEGORY_LABEL[r.category || 'platform'] || r.category,
                sentAt: r.sent_at || r.created_at,
                unread: !r.read_at,
                refType: r.ref_type || null,
                refId: r.ref_id || null,
            })),
            total,
            page,
            pageSize,
        };
    }
    async countUnread(userId) {
        const hasOrders = await this.userHasOrders(userId);
        const audience = this.audienceSql(hasOrders, userId);
        const rows = await this.mysqlService.query(`SELECT COUNT(1) AS total
       FROM inbox_message m
       LEFT JOIN inbox_message_user u
         ON u.message_id = m.id AND u.user_id = ?
       WHERE m.status = 'sent'
         AND (u.deleted_at IS NULL)
         AND u.read_at IS NULL
         AND ${audience.clause}`, [userId, ...audience.params]);
        return Number(rows[0]?.total || 0);
    }
    async getDetail(userId, id) {
        const hasOrders = await this.userHasOrders(userId);
        const rows = await this.mysqlService.query(`SELECT m.*, u.read_at, u.deleted_at
       FROM inbox_message m
       LEFT JOIN inbox_message_user u
         ON u.message_id = m.id AND u.user_id = ?
       WHERE m.id = ? AND m.status = 'sent'
       LIMIT 1`, [userId, id]);
        if (!rows.length || rows[0].deleted_at) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '消息不存在');
        }
        const m = rows[0];
        if (!this.canAccessMessage(m, userId, hasOrders)) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '消息不存在');
        }
        await this.markRead(userId, id);
        return {
            id: m.id,
            title: m.title,
            category: m.category || 'platform',
            categoryLabel: CATEGORY_LABEL[m.category || 'platform'] || m.category,
            content: m.content || '',
            sentAt: m.sent_at || m.created_at,
            unread: false,
            refType: m.ref_type || null,
            refId: m.ref_id || null,
        };
    }
    async markRead(userId, messageId) {
        await this.mysqlService.execute(`INSERT INTO inbox_message_user (user_id, message_id, read_at)
       VALUES (?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         read_at = IFNULL(read_at, NOW()),
         deleted_at = NULL`, [userId, messageId]);
    }
    async markAllRead(userId, category) {
        const hasOrders = await this.userHasOrders(userId);
        const where = [`m.status = 'sent'`];
        const params = [];
        const audience = this.audienceSql(hasOrders, userId);
        where.push(audience.clause);
        params.push(...audience.params);
        const cat = String(category || '').trim();
        if (['platform', 'system', 'order'].includes(cat)) {
            where.push(`m.category = ?`);
            params.push(cat);
        }
        const msgs = await this.mysqlService.query(`SELECT m.id FROM inbox_message m WHERE ${where.join(' AND ')}`, params);
        for (const row of msgs) {
            await this.markRead(userId, row.id);
        }
        return { updated: msgs.length };
    }
    async softDelete(userId, messageId) {
        const rows = await this.mysqlService.query(`SELECT id FROM inbox_message WHERE id = ? AND status = 'sent' LIMIT 1`, [messageId]);
        if (!rows.length) {
            throw new biz_error_1.BizError(error_codes_1.ErrorCode.NOT_FOUND, '消息不存在');
        }
        await this.mysqlService.execute(`INSERT INTO inbox_message_user (user_id, message_id, deleted_at)
       VALUES (?, ?, NOW())
       ON DUPLICATE KEY UPDATE deleted_at = NOW()`, [userId, messageId]);
        return { ok: true };
    }
    /** 向指定小程序用户发送订单类站内信 */
    async sendOrderNotice(input) {
        const userId = String(input.userId || '').trim();
        const orderId = String(input.orderId || '').trim();
        const title = String(input.title || '').trim();
        if (!userId || !orderId || !title)
            return null;
        const exist = await this.mysqlService.query(`SELECT id FROM inbox_message
       WHERE ref_type = 'order' AND ref_id = ? AND title = ? AND status = 'sent'
       LIMIT 1`, [orderId, title]);
        if (exist.length)
            return exist[0].id;
        const id = (0, crypto_1.newId)('msg');
        await this.mysqlService.execute(`INSERT INTO inbox_message
         (id, title, audience, category, content, status, sent_at,
          target_user_id, ref_type, ref_id)
       VALUES (?, ?, 'user', 'order', ?, 'sent', NOW(), ?, 'order', ?)`, [id, title, input.content, userId, orderId]);
        return id;
    }
    async mpUserIdByOrderId(orderId) {
        const rows = await this.mysqlService.query(`SELECT l.mp_user_id
       FROM lease_order o
       INNER JOIN lead_intent l ON l.id = o.lead_id
       WHERE o.id = ? AND l.mp_user_id IS NOT NULL AND l.mp_user_id != ''
       LIMIT 1`, [orderId]);
        return rows.length ? String(rows[0].mp_user_id) : null;
    }
    async notifyOrderSigned(orderId, orderCode) {
        const userId = await this.mpUserIdByOrderId(orderId);
        if (!userId)
            return;
        await this.sendOrderNotice({
            userId,
            orderId,
            title: `订单 ${orderCode} 待装机`,
            content: `合同已签署，订单 ${orderCode} 进入待装机状态。商务将于 48 小时内联系确认装机时间与地址。您可在「我的订单」查看详情与合同附件。`,
        });
    }
    async notifyOrderInstalled(orderId, orderCode, installQty) {
        const userId = await this.mpUserIdByOrderId(orderId);
        if (!userId)
            return;
        const qtyText = installQty != null && installQty > 0 ? `（共 ${installQty} 台）` : '';
        await this.sendOrderNotice({
            userId,
            orderId,
            title: `订单 ${orderCode} 已装机`,
            content: `装机完成${qtyText}，可在「我的订单」查看装机凭证与商务联系电话。`,
        });
    }
    async notifyOrderCancelled(orderId, orderCode) {
        const userId = await this.mpUserIdByOrderId(orderId);
        if (!userId)
            return;
        await this.sendOrderNotice({
            userId,
            orderId,
            title: `订单 ${orderCode} 已取消`,
            content: `订单 ${orderCode} 已取消。如有疑问请联系客服或对账商务。`,
        });
    }
    async notifyOrderDone(orderId, orderCode) {
        const userId = await this.mpUserIdByOrderId(orderId);
        if (!userId)
            return;
        await this.sendOrderNotice({
            userId,
            orderId,
            title: `订单 ${orderCode} 已完成`,
            content: `订单 ${orderCode} 已完成履约。感谢您的信任，后续维保与续租事宜请联系商务。`,
        });
    }
};
exports.MpMessageService = MpMessageService;
__decorate([
    (0, core_1.Inject)(),
    __metadata("design:type", mysql_service_1.MysqlService)
], MpMessageService.prototype, "mysqlService", void 0);
exports.MpMessageService = MpMessageService = __decorate([
    (0, core_1.Provide)()
], MpMessageService);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibXAtbWVzc2FnZS5zZXJ2aWNlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3NlcnZpY2UvbXAtbWVzc2FnZS5zZXJ2aWNlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7OztBQUFBLHlDQUFpRDtBQUVqRCxtREFBK0M7QUFDL0MsbURBQStDO0FBQy9DLHVEQUFrRDtBQUNsRCw2Q0FBdUQ7QUFFdkQsTUFBTSxjQUFjLEdBQTJCO0lBQzdDLFFBQVEsRUFBRSxNQUFNO0lBQ2hCLE1BQU0sRUFBRSxNQUFNO0lBQ2QsS0FBSyxFQUFFLE1BQU07Q0FDZCxDQUFDO0FBR0ssSUFBTSxnQkFBZ0IsR0FBdEIsTUFBTSxnQkFBZ0I7SUFFM0IsWUFBWSxDQUFlO0lBRTNCLDhDQUE4QztJQUN0QyxLQUFLLENBQUMsYUFBYSxDQUFDLE1BQWM7UUFDeEMsTUFBTSxPQUFPLEdBQUcsTUFBTSxJQUFJLENBQUMsWUFBWSxDQUFDLEtBQUssQ0FDM0M7Ozs7ZUFJUyxFQUNULENBQUMsTUFBTSxDQUFDLENBQ1QsQ0FBQztRQUNGLElBQUksT0FBTyxDQUFDLE1BQU07WUFBRSxPQUFPLElBQUksQ0FBQztRQUVoQyxNQUFNLEtBQUssR0FBRyxNQUFNLElBQUksQ0FBQyxZQUFZLENBQUMsS0FBSyxDQUN6Qyx1REFBdUQsRUFDdkQsQ0FBQyxNQUFNLENBQUMsQ0FDVCxDQUFDO1FBQ0YsTUFBTSxNQUFNLEdBQUcsTUFBTSxDQUFDLEtBQUssQ0FBQyxDQUFDLENBQUMsRUFBRSxZQUFZLElBQUksRUFBRSxDQUFDLENBQUM7UUFDcEQsSUFBSSxDQUFDLE1BQU07WUFBRSxPQUFPLEtBQUssQ0FBQztRQUMxQixJQUFJLEtBQUssR0FBRyxFQUFFLENBQUM7UUFDZixJQUFJLENBQUM7WUFDSCxLQUFLLEdBQUcsSUFBQSxxQkFBWSxFQUFDLE1BQU0sQ0FBQyxDQUFDLElBQUksRUFBRSxDQUFDO1FBQ3RDLENBQUM7UUFBQyxNQUFNLENBQUM7WUFDUCxPQUFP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