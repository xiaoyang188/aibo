import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId } from '../common/crypto';
import {
  AdminNoticePayload,
  AdminNoticeStreamService,
} from './admin-notice-stream.service';

export interface AdminNoticeRow extends RowDataPacket {
  id: string;
  type: string;
  title: string;
  message: string;
  ref_type: string | null;
  ref_id: string | null;
  is_read: number;
  created_at: Date;
}

function relativeTime(d: Date) {
  const diff = Date.now() - d.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return '刚刚';
  if (min < 60) return `${min}分钟前`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour}小时前`;
  const day = Math.floor(hour / 24);
  if (day === 1) return '昨天';
  if (day < 7) return `${day}天前`;
  return d.toISOString().slice(0, 10);
}

@Provide()
export class AdminNoticeService {
  @Inject()
  mysqlService: MysqlService;

  @Inject()
  adminNoticeStreamService: AdminNoticeStreamService;

  private toPayload(
    r: Pick<
      AdminNoticeRow,
      'id' | 'type' | 'title' | 'message' | 'ref_type' | 'ref_id' | 'is_read' | 'created_at'
    >
  ): AdminNoticePayload {
    return {
      id: r.id,
      type: r.type,
      title: r.title,
      message: r.message,
      refType: r.ref_type,
      refId: r.ref_id,
      isRead: Number(r.is_read) === 1,
      date: relativeTime(new Date(r.created_at)),
      createdAt: new Date(r.created_at).toISOString(),
    };
  }

  async notifyNewLead(input: {
    leadId: string;
    code: string;
    contactName: string;
    city?: string | null;
    sourceLabel?: string;
  }) {
    const parts = [
      input.code,
      input.contactName,
      input.city?.trim() || '',
      input.sourceLabel || '',
    ].filter(Boolean);
    const id = newId('notice');
    await this.mysqlService.execute(
      `INSERT INTO admin_notice (id, type, title, message, ref_type, ref_id, is_read, created_at)
       VALUES (?, 'lead', ?, ?, 'lead', ?, 0, NOW())`,
      [
        id,
        '新留资线索',
        parts.join(' · '),
        input.leadId,
      ]
    );
    const item = this.toPayload({
      id,
      type: 'lead',
      title: '新留资线索',
      message: parts.join(' · '),
      ref_type: 'lead',
      ref_id: input.leadId,
      is_read: 0,
      created_at: new Date(),
    });
    this.adminNoticeStreamService.publishNotice(item);
    return id;
  }

  async list(limit = 20) {
    const size = Math.min(50, Math.max(1, Number(limit) || 20));
    const rows = await this.mysqlService.query<AdminNoticeRow[]>(
      `SELECT * FROM admin_notice ORDER BY created_at DESC LIMIT ?`,
      [size]
    );
    const unreadRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total FROM admin_notice WHERE is_read = 0`
    );
    return {
      list: rows.map((r) => this.toPayload(r)),
      unreadCount: Number(unreadRows[0]?.total || 0),
    };
  }

  async markRead(id: string) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id FROM admin_notice WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '消息不存在');
    await this.mysqlService.execute(
      `UPDATE admin_notice SET is_read = 1 WHERE id = ?`,
      [id]
    );
    return { id, isRead: true };
  }

  async markAllRead() {
    await this.mysqlService.execute(
      `UPDATE admin_notice SET is_read = 1 WHERE is_read = 0`
    );
    return { ok: true };
  }

  async clearAll() {
    await this.mysqlService.execute(`DELETE FROM admin_notice`);
    return { ok: true };
  }
}
