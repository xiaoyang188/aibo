import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { MpAuthService } from './mp-auth.service';

@Provide()
export class MpMessageService {
  @Inject()
  mysqlService: MysqlService;

  @Inject()
  mpAuthService: MpAuthService;

  private async userHasOrders(userId: string): Promise<boolean> {
    let phone = '';
    try {
      phone = await this.mpAuthService.getBoundPhone(userId);
    } catch {
      return false;
    }
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT o.id
       FROM lease_order o
       INNER JOIN customer c ON c.id = o.customer_id
       WHERE c.phone = ?
       LIMIT 1`,
      [phone]
    );
    return rows.length > 0;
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

    if (hasOrders) {
      where.push(`m.audience IN ('all','order_users')`);
    } else {
      where.push(`m.audience = 'all'`);
    }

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
              u.read_at
       ${joinSql}
       ${whereSql}
       ORDER BY m.sent_at DESC, m.created_at DESC
       LIMIT ? OFFSET ?`,
      listParams
    );

    const categoryLabel: Record<string, string> = {
      platform: '平台公告',
      system: '系统通知',
      order: '订单消息',
    };

    return {
      list: rows.map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category || 'platform',
        categoryLabel: categoryLabel[r.category || 'platform'] || r.category,
        sentAt: r.sent_at || r.created_at,
        unread: !r.read_at,
      })),
      total,
      page,
      pageSize,
    };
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
    if (m.audience === 'order_users' && !hasOrders) {
      throw new BizError(ErrorCode.NOT_FOUND, '消息不存在');
    }

    await this.markRead(userId, id);

    const categoryLabel: Record<string, string> = {
      platform: '平台公告',
      system: '系统通知',
      order: '订单消息',
    };
    return {
      id: m.id,
      title: m.title,
      category: m.category || 'platform',
      categoryLabel: categoryLabel[m.category || 'platform'] || m.category,
      content: m.content || '',
      sentAt: m.sent_at || m.created_at,
      unread: false,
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
    if (hasOrders) {
      where.push(`m.audience IN ('all','order_users')`);
    } else {
      where.push(`m.audience = 'all'`);
    }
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
}
