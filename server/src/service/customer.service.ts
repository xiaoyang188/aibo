import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { isMobilePhone } from '../common/crypto';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';

export type CustomerType = 'contract' | 'mp_user';

interface CustomerRow extends RowDataPacket {
  id: string;
  name: string;
  type: CustomerType;
  contact_name: string | null;
  phone: string | null;
  city: string | null;
  last_active_at: Date | null;
  created_at: Date;
  updated_at: Date;
  order_count?: number;
}

interface OrderBriefRow extends RowDataPacket {
  id: string;
  code: string;
  device_summary: string;
  sales_name: string | null;
  signed_at: string | Date | null;
  status: string;
  monthly_rent: string | number | null;
}

const TYPE_LABEL: Record<CustomerType, string> = {
  contract: '签约客户',
  mp_user: '小程序用户',
};

const ORDER_STATUS_LABEL: Record<string, string> = {
  pending_install: '待装机',
  fulfilling: '已装机',
  done: '已完成',
  cancelled: '已取消',
};

@Provide()
export class CustomerService {
  @Inject()
  mysqlService: MysqlService;

  async list(query: {
    type?: string;
    keyword?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 20)));
    const where: string[] = [];
    const params: any[] = [];
    if (query.type && TYPE_LABEL[query.type as CustomerType]) {
      where.push('c.type = ?');
      params.push(query.type);
    }
    if (query.keyword?.trim()) {
      const kw = `%${query.keyword.trim()}%`;
      where.push(
        '(c.name LIKE ? OR c.contact_name LIKE ? OR c.phone LIKE ? OR c.city LIKE ?)'
      );
      params.push(kw, kw, kw, kw);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT COUNT(1) AS total FROM customer c ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const rows = await this.mysqlService.query<CustomerRow[]>(
      `SELECT c.*,
        (SELECT COUNT(1) FROM lease_order o WHERE o.customer_id = c.id) AS order_count
       FROM customer c
       ${whereSql}
       ORDER BY c.updated_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    );
    return {
      list: rows.map((r) => this.toDto(r)),
      total,
      page,
      pageSize,
    };
  }

  async getById(id: string) {
    const rows = await this.mysqlService.query<CustomerRow[]>(
      `SELECT c.*,
        (SELECT COUNT(1) FROM lease_order o WHERE o.customer_id = c.id) AS order_count
       FROM customer c
       WHERE c.id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new BizError(ErrorCode.NOT_FOUND, '客户不存在');

    const dto = this.toDto(rows[0]);
    const orders = await this.mysqlService.query<OrderBriefRow[]>(
      `SELECT id, code, device_summary, sales_name, signed_at, status, monthly_rent
       FROM lease_order
       WHERE customer_id = ?
       ORDER BY updated_at DESC
       LIMIT 50`,
      [id]
    );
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

  async update(
    id: string,
    input: {
      name?: string;
      contactName?: string | null;
      phone?: string | null;
      city?: string | null;
    }
  ) {
    await this.getById(id);
    const fields: string[] = [];
    const params: any[] = [];

    if (input.name !== undefined) {
      const name = String(input.name || '').trim();
      if (!name) throw new BizError(ErrorCode.VALIDATION, '客户名称不能为空');
      fields.push('name = ?');
      params.push(name);
    }
    if (input.contactName !== undefined) {
      fields.push('contact_name = ?');
      params.push(input.contactName?.trim() || null);
    }
    if (input.phone !== undefined) {
      const phone = String(input.phone || '').trim();
      if (phone && !isMobilePhone(phone)) {
        throw new BizError(ErrorCode.VALIDATION, '请填写正确手机号');
      }
      fields.push('phone = ?');
      params.push(phone || null);
    }
    if (input.city !== undefined) {
      fields.push('city = ?');
      params.push(input.city?.trim() || null);
    }

    if (!fields.length) return this.getById(id);
    params.push(id);
    await this.mysqlService.execute(
      `UPDATE customer SET ${fields.join(', ')}, last_active_at = NOW(), updated_at = NOW() WHERE id = ?`,
      params
    );
    return this.getById(id);
  }

  private toDto(r: CustomerRow) {
    const type = r.type as CustomerType;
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
      orders: undefined as
        | Array<{
            id: string;
            code: string;
            deviceSummary: string;
            salesName: string | null;
            signedAt: string | Date | null;
            status: string;
            statusLabel: string;
            monthlyRent: number | null;
          }>
        | undefined,
    };
  }
}
