import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { decryptPhone, newId } from '../common/crypto';

const CATEGORY_LABEL: Record<string, string> = {
  platform: '平台公告',
  system: '系统通知',
  order: '订单消息',
};

@Provide()
export class MpMessageService {
  @Inject()
  mysqlService: MysqlService;

  /** 小程序「我的订单」同源，并兼容未记 mp_user_id、仅留了手机号的签约单 */
  private async userHasOrders(userId: string): Promise<boolean> {
    const viaLead = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT o.id
       FROM lease_order o
       INNER JOIN lead_intent l ON l.id = o.lead_id
       WHERE l.mp_user_id = ?
       LIMIT 1`,
      [userId]
    );
    if (viaLead.length) return true;

    const users = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT phone_cipher FROM mp_user WHERE id = ? LIMIT 1`,
      [userId]
    );
    const cipher = String(users[0]?.phone_cipher || '');
    if (!cipher) return false;
    let phone = '';
    try {
      phone = decryptPhone(cipher).trim();
    } catch {
      return false;
    }
    if (!phone) return false;

    const viaPhone = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT o.id
       FROM lease_order o
       LEFT JOIN lead_intent l ON l.id = o.lead_id
       LEFT JOIN customer c ON c.id = o.customer_id
       WHERE l.phone = ? OR c.phone = ?
       LIMIT 1`,
      [phone, phone]
    );
    return viaPhone.length > 0;
  }

  /** 用户可见的广播 + 本人定向消息 */
  private audienceSql(hasOrders: boolean, userId: string) {
    return {
      clause: `(
        m.audience = 'all'
        OR (m.audience = 'order_users' AND ? = 1)
        OR (m.audience = 'user' AND m.target_user_id = ?)
      )`,
      params: [hasOrders ? 1 : 0, userId],
    };
  }

  private canAccessMessage(
    m: RowDataPacket,
    userId: string,
    hasOrders: boolean
  ) {
    if (m.audience === 'all') return true;
    if (m.audience === 'order_users') return hasOrders;
    if (m.audience === 'user') return m.target_user_id === userId;
    return false;
  }

  async list(query: {
    userId: string;
    category?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 20)));
    const hasOrders = await this.userHasOrders(query.userId);

    const where: string[] = [`m.status = 'sent'`, `(u.deleted_at IS NULL)`];
    const params: any[] = [];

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
    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total ${joinSql} ${whereSql}`,
      countParams
    );
    const total = Number(countRows[0]?.total || 0);

    const listParams = [
      query.userId,
      ...params,
      pageSize,
      (page - 1) * pageSize,
    ];
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT m.id, m.title, m.category, m.audience, m.sent_at, m.created_at,
              m.ref_type, m.ref_id, u.read_at
       ${joinSql}
       ${whereSql}
       ORDER BY m.sent_at DESC, m.created_at DESC
       LIMIT ? OFFSET ?`,
      listParams
    );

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

  async countUnread(userId: string) {
    const hasOrders = await this.userHasOrders(userId);
    const audience = this.audienceSql(hasOrders, userId);
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total
       FROM inbox_message m
       LEFT JOIN inbox_message_user u
         ON u.message_id = m.id AND u.user_id = ?
       WHERE m.status = 'sent'
         AND (u.deleted_at IS NULL)
         AND u.read_at IS NULL
         AND ${audience.clause}`,
      [userId, ...audience.params]
    );
    return Number(rows[0]?.total || 0);
  }

  async getDetail(userId: string, id: string) {
    const hasOrders = await this.userHasOrders(userId);
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT m.*, u.read_at, u.deleted_at
       FROM inbox_message m
       LEFT JOIN inbox_message_user u
         ON u.message_id = m.id AND u.user_id = ?
       WHERE m.id = ? AND m.status = 'sent'
       LIMIT 1`,
      [userId, id]
    );
    if (!rows.length || rows[0].deleted_at) {
      throw new BizError(ErrorCode.NOT_FOUND, '消息不存在');
    }
    const m = rows[0];
    if (!this.canAccessMessage(m, userId, hasOrders)) {
      throw new BizError(ErrorCode.NOT_FOUND, '消息不存在');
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

  async markRead(userId: string, messageId: string) {
    await this.mysqlService.execute(
      `INSERT INTO inbox_message_user (user_id, message_id, read_at)
       VALUES (?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         read_at = IFNULL(read_at, NOW()),
         deleted_at = NULL`,
      [userId, messageId]
    );
  }

  async markAllRead(userId: string, category?: string) {
    const hasOrders = await this.userHasOrders(userId);
    const where: string[] = [`m.status = 'sent'`];
    const params: any[] = [];
    const audience = this.audienceSql(hasOrders, userId);
    where.push(audience.clause);
    params.push(...audience.params);

    const cat = String(category || '').trim();
    if (['platform', 'system', 'order'].includes(cat)) {
      where.push(`m.category = ?`);
      params.push(cat);
    }

    const msgs = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT m.id FROM inbox_message m WHERE ${where.join(' AND ')}`,
      params
    );
    for (const row of msgs) {
      await this.markRead(userId, row.id);
    }
    return { updated: msgs.length };
  }

  async softDelete(userId: string, messageId: string) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id FROM inbox_message WHERE id = ? AND status = 'sent' LIMIT 1`,
      [messageId]
    );
    if (!rows.length) {
      throw new BizError(ErrorCode.NOT_FOUND, '消息不存在');
    }
    await this.mysqlService.execute(
      `INSERT INTO inbox_message_user (user_id, message_id, deleted_at)
       VALUES (?, ?, NOW())
       ON DUPLICATE KEY UPDATE deleted_at = NOW()`,
      [userId, messageId]
    );
    return { ok: true };
  }

  /** 向指定小程序用户发送订单类站内信 */
  async sendOrderNotice(input: {
    userId: string;
    orderId: string;
    title: string;
    content: string;
  }) {
    const userId = String(input.userId || '').trim();
    const orderId = String(input.orderId || '').trim();
    const title = String(input.title || '').trim();
    if (!userId || !orderId || !title) return null;

    const exist = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id FROM inbox_message
       WHERE ref_type = 'order' AND ref_id = ? AND title = ? AND status = 'sent'
       LIMIT 1`,
      [orderId, title]
    );
    if (exist.length) return exist[0].id;

    const id = newId('msg');
    await this.mysqlService.execute(
      `INSERT INTO inbox_message
         (id, title, audience, category, content, status, sent_at,
          target_user_id, ref_type, ref_id)
       VALUES (?, ?, 'user', 'order', ?, 'sent', NOW(), ?, 'order', ?)`,
      [id, title, input.content, userId, orderId]
    );
    return id;
  }

  private async mpUserIdByOrderId(orderId: string): Promise<string | null> {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT l.mp_user_id
       FROM lease_order o
       INNER JOIN lead_intent l ON l.id = o.lead_id
       WHERE o.id = ? AND l.mp_user_id IS NOT NULL AND l.mp_user_id != ''
       LIMIT 1`,
      [orderId]
    );
    return rows.length ? String(rows[0].mp_user_id) : null;
  }

  async notifyOrderSigned(orderId: string, orderCode: string) {
    const userId = await this.mpUserIdByOrderId(orderId);
    if (!userId) return;
    await this.sendOrderNotice({
      userId,
      orderId,
      title: `订单 ${orderCode} 待装机`,
      content: `合同已签署，订单 ${orderCode} 进入待装机状态。商务将于 48 小时内联系确认装机时间与地址。您可在「我的订单」查看详情与合同附件。`,
    });
  }

  async notifyOrderInstalled(
    orderId: string,
    orderCode: string,
    installQty?: number | null
  ) {
    const userId = await this.mpUserIdByOrderId(orderId);
    if (!userId) return;
    const qtyText =
      installQty != null && installQty > 0 ? `（共 ${installQty} 台）` : '';
    await this.sendOrderNotice({
      userId,
      orderId,
      title: `订单 ${orderCode} 已装机`,
      content: `装机完成${qtyText}，可在「我的订单」查看装机凭证与商务联系电话。`,
    });
  }

  async notifyOrderCancelled(orderId: string, orderCode: string) {
    const userId = await this.mpUserIdByOrderId(orderId);
    if (!userId) return;
    await this.sendOrderNotice({
      userId,
      orderId,
      title: `订单 ${orderCode} 已取消`,
      content: `订单 ${orderCode} 已取消。如有疑问请联系客服或对账商务。`,
    });
  }

  async notifyOrderDone(orderId: string, orderCode: string) {
    const userId = await this.mpUserIdByOrderId(orderId);
    if (!userId) return;
    await this.sendOrderNotice({
      userId,
      orderId,
      title: `订单 ${orderCode} 已完成`,
      content: `订单 ${orderCode} 已完成履约。感谢您的信任，后续维保与续租事宜请联系商务。`,
    });
  }
}
